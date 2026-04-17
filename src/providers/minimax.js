const API_URL = 'https://api.minimaxi.com/v1/image_generation';
const DEFAULT_MODEL = 'image-01';

export async function generateImage({ apiKey, prompt, aspectRatio, model, width, height }) {
  const body = {
    model: model || DEFAULT_MODEL,
    prompt,
    response_format: 'base64',
  };

  if (width && height) {
    body.width = width;
    body.height = height;
  } else {
    body.aspect_ratio = aspectRatio || '1:1';
  }

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      msg = err.message || err.error || JSON.stringify(err);
    } catch {}
    throw new Error(`MiniMax API 请求失败: ${msg}`);
  }

  const data = await res.json();

  const images = data?.data?.image_base64;
  if (!images || images.length === 0) {
    throw new Error(`MiniMax API 返回数据异常: ${JSON.stringify(data)}`);
  }

  return images.map((b64) => Buffer.from(b64, 'base64'));
}
