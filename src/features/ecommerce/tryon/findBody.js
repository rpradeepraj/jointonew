// Finds the body in a photo, entirely in the browser. The photo is never uploaded;
// only the detector itself is downloaded, the first time someone uses the fitting room.

const VERSION = '1.5.0'; // keep equal to @mediapipe/tasks-vision in package.json
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

const PARTS = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite';

let detector = null;
function getDetector() {
  if (!detector) {
    detector = (async () => {
      const { FilesetResolver, ImageSegmenter, PoseLandmarker } = await import('@mediapipe/tasks-vision');
      const files = await FilesetResolver.forVisionTasks(WASM);
      const [pose, parts] = await Promise.all([
        PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL }, runningMode: 'IMAGE', numPoses: 2
        }),
        ImageSegmenter.createFromOptions(files, {
          baseOptions: { modelAssetPath: PARTS }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false
        })
      ]);
      return { pose, parts };
    })();
    detector.catch(() => { detector = null; }); // allow another try after a failed download
  }
  return detector;
}

/** Starts the one-time download early, while the visitor is still choosing a photo. */
export const warmUp = () => { getDetector().catch(() => {}); };

/** Opens the chosen file upright and no larger than needed. */
export async function readPhoto(file) {
  if (!file.type.startsWith('image/')) throw new Error('Choose a photo file, such as a JPG or PNG.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } catch {
    throw new Error("This photo couldn't be opened. Try a JPG or PNG.");
  } finally { URL.revokeObjectURL(url); }
}

/** Splits the upper body into person, hair and face, skin, clothes. Works on a close crop, where the detail is. */
function findParts(segmenter, canvas, j, sw, torso) {
  const side = Math.round(Math.max(torso * 2.3, sw * 3.6));
  const x = Math.round((j.shoulderL.x + j.shoulderR.x + j.hipL.x + j.hipR.x) / 4 - side / 2);
  const y = Math.round((j.shoulderL.y + j.shoulderR.y) / 2 + torso * 0.42 - side / 2);
  const crop = document.createElement('canvas');
  crop.width = crop.height = 512;
  const g = crop.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(canvas, x, y, side, side, 0, 0, 512, 512);
  const result = segmenter.segment(crop);
  const size = result.confidenceMasks[0].width;
  const [back, hair, skin, face, clothes, other] = result.confidenceMasks.map((m) => m.getAsFloat32Array().slice());
  result.close();
  const head = hair.map((v, i) => Math.min(1, v + face[i] + (other ? other[i] : 0)));
  return { masks: [back.map((v) => 1 - v), head, skin, clothes], size, x, y, side };
}

/**
 * → { width, height, j, parts } with joints in photo pixels.
 * "L" and "R" mean the left and right side of the photo.
 */
export async function findBody(canvas) {
  let found, tools;
  try { tools = await getDetector(); found = tools.pose.detect(canvas); } catch (e) {
    console.warn('Body detector failed', e);
    throw new Error("The fitting room couldn't load. Check your connection and try again.");
  }
  const { width, height } = canvas;
  const people = found.landmarks;
  if (people.length !== 1) {
    throw new Error(people.length ? 'There is more than one person in this photo. Use one of just you.' : 'No one was found in this photo. Use a clear photo of you standing, facing the camera.');
  }
  const at = (i) => { const p = people[0][i]; return { x: p.x * width, y: p.y * height, seen: p.visibility ?? 1 }; };
  const pair = (a, b) => { const p = at(a), q = at(b); return at(11).x < at(12).x ? [p, q] : [q, p]; };
  const j = {};
  [['shoulder', 11, 12], ['elbow', 13, 14], ['wrist', 15, 16], ['hand', 19, 20], ['hip', 23, 24]]
    .forEach(([name, a, b]) => { [j[`${name}L`], j[`${name}R`]] = pair(a, b); });

  const sw = Math.hypot(j.shoulderR.x - j.shoulderL.x, j.shoulderR.y - j.shoulderL.y);
  const torso = (j.hipL.y + j.hipR.y - j.shoulderL.y - j.shoulderR.y) / 2;
  if (Math.min(j.shoulderL.seen, j.shoulderR.seen) < 0.5 || torso < sw * 0.4 || sw < torso * 0.38) {
    throw new Error('The shoulders and waist need to be clear. Stand facing the camera, from head to at least hips.');
  }

  return { width, height, j, parts: findParts(tools.parts, canvas, j, sw, torso) };
}
