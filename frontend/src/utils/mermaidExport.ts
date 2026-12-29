import { downloadTextFile } from '../hooks/useChatExport';

export function sanitizeArtifactFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^\w\u0400-\u04FF-]+/gi, '_')
      .replace(/^_+|_+$/g, '') || 'artifact'
  );
}

export function downloadMermaidSvg(svg: string, title: string): void {
  const safeTitle = sanitizeArtifactFilename(title);
  downloadTextFile(svg, `${safeTitle}.svg`, 'image/svg+xml;charset=utf-8');
}

export async function downloadMermaidPng(
  svg: string,
  title: string,
  scale = 2
): Promise<void> {
  const safeTitle = sanitizeArtifactFilename(title);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  let pngUrl: string | null = null;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load SVG into Image'));
      image.src = svgUrl;
    });

    const width = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 600) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode PNG'));
        }
      }, 'image/png');
    });

    pngUrl = URL.createObjectURL(pngBlob);
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${safeTitle}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(svgUrl);
    if (pngUrl) {
      URL.revokeObjectURL(pngUrl);
    }
  }
}
