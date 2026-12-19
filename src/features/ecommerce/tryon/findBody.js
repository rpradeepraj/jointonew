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
          baseOptions: { modelAssetPath: MODEL }, runningMode: 'IMAGE', numPoses: 2, outputSegmentationMasks: true
        }),
        ImageSegmenter.createFromOptions(files, {
          baseOptions: { modelAssetPath: PARTS }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false
        }).catch((e) => { console.warn('Clothes detector unavailable, using the simpler fit', e); return null; })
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

/** Splits the upper body into hair, skin and clothes. Works on a close crop, where the detail is. */
function findParts(segmenter, canvas, j, sw, torso) {
  if (!segmenter) return null;
  const side = Math.round(Math.max(torso * 2.3, sw * 3.6));
  const cx = (j.shoulderL.x + j.shoulderR.x + j.hipL.x + j.hipR.x) / 4;
  const cy = (j.shoulderL.y + j.shoulderR.y) / 2 - torso * 0.42;
  const x = cx - side / 2, y = cy - side / 2; // lower-left corner, y up
  const size = 512;
  const crop = document.createElement('canvas');
  crop.width = crop.height = size;
  crop.getContext('2d').drawImage(canvas, x, canvas.height - (y + side), side, side, 0, 0, size, size);
  const result = segmenter.segment(crop);
  const m = result.confidenceMasks.map((mask) => ({ w: mask.width, h: mask.height, d: mask.getAsFloat32Array() }));
  const [back, hair, skin, face, clothes] = m;
  const n = back.w, data = new Uint8Array(n * n * 4);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const i = r * n + c, o = ((n - 1 - r) * n + c) * 4;
      data[o] = 255 * (1 - back.d[i]);
      data[o + 1] = 255 * Math.min(1, hair.d[i] + face.d[i]);
      data[o + 2] = 255 * skin.d[i];
      data[o + 3] = 255 * clothes.d[i];
    }
  }
  result.close();
  return { data, size: n, x, y, side };
}

/**
 * → { width, height, j, halfWidth, parts } with joints in photo pixels, y pointing up.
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
  const release = () => found.segmentationMasks?.forEach((m) => m.close());
  if (people.length !== 1) {
    release();
    throw new Error(people.length ? 'There is more than one person in this photo. Use one of just you.' : 'No one was found in this photo. Use a clear photo of you standing, facing the camera.');
  }
  const at = (i) => { const p = people[0][i]; return { x: p.x * width, y: (1 - p.y) * height, z: -p.z * width, seen: p.visibility ?? 1 }; };
  const pair = (a, b) => { const p = at(a), q = at(b); return at(11).x < at(12).x ? [p, q] : [q, p]; };
  const j = {};
  [['shoulder', 11, 12], ['elbow', 13, 14], ['wrist', 15, 16], ['hand', 19, 20], ['hip', 23, 24]]
    .forEach(([name, a, b]) => { [j[`${name}L`], j[`${name}R`]] = pair(a, b); });

  const sw = Math.hypot(j.shoulderR.x - j.shoulderL.x, j.shoulderR.y - j.shoulderL.y);
  const torso = (j.shoulderL.y + j.shoulderR.y - j.hipL.y - j.hipR.y) / 2;
  if (Math.min(j.shoulderL.seen, j.shoulderR.seen) < 0.5 || torso < sw * 0.4 || sw < torso * 0.38) {
    release();
    throw new Error('The shoulders and waist need to be clear. Stand facing the camera, from head to at least hips.');
  }

  const mask = found.segmentationMasks?.[0];
  const data = mask ? mask.getAsFloat32Array().slice() : null;
  const mw = mask?.width, mh = mask?.height;
  release();
  /** Distance from (x, y) to the edge of the body along the row. Null without a mask. */
  const halfWidth = (x, y) => {
    if (!data) return null;
    const row = Math.round((1 - y / height) * mh), mid = Math.round((x / width) * mw);
    if (row < 0 || row >= mh || !(data[row * mw + mid] > 0.5)) return null;
    let l = mid, r = mid;
    while (l > 0 && data[row * mw + l] > 0.5) l--;
    while (r < mw - 1 && data[row * mw + r] > 0.5) r++;
    return (Math.min(mid - l, r - mid) / mw) * width; // the nearer edge: an arm may widen the other
  };
  let parts = null;
  try { parts = findParts(tools.parts, canvas, j, sw, torso); } catch (e) { console.warn('Clothes detection failed', e); }
  return { width, height, j, halfWidth, parts };
}
