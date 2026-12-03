export interface SamplePhotoSpec {
  id: string;
  name: string;
  subtitle: string;
  render: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

export const SAMPLE_PHOTOS: SamplePhotoSpec[] = [
  {
    id: 'sample-botanical',
    name: 'Emerald Botanical',
    subtitle: 'Lush greens, warm florals & deep shadows',
    render: (ctx, w, h) => {
      // Deep studio backdrop
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#0a1412');
      bg.addColorStop(0.5, '#132a24');
      bg.addColorStop(1, '#080c10');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Soft sunlight glow
      const glow = ctx.createRadialGradient(w * 0.72, h * 0.22, 20, w * 0.72, h * 0.22, w * 0.65);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
      glow.addColorStop(0.35, 'rgba(34, 197, 94, 0.28)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Layered botanical leaves (greens & aquas)
      const leafColors = ['#15803d', '#16a34a', '#22c55e', '#10b981', '#0d9488', '#4ade80'];
      for (let i = 0; i < 18; i++) {
        ctx.save();
        const cx = w * (0.15 + ((i * 37) % 75) / 100);
        const cy = h * (0.22 + ((i * 53) % 68) / 100);
        ctx.translate(cx, cy);
        ctx.rotate((i * 0.45) - 1.2);
        ctx.fillStyle = leafColors[i % leafColors.length];
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.14, w * 0.048, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Vivid petals (red, orange, magenta, purple)
      const blossoms = [
        { x: 0.38, y: 0.48, r: 0.11, c1: '#fb7185', c2: '#e11d48' },
        { x: 0.56, y: 0.56, r: 0.09, c1: '#fb923c', c2: '#ea580c' },
        { x: 0.48, y: 0.34, r: 0.08, c1: '#e879f9', c2: '#9333ea' },
        { x: 0.68, y: 0.44, r: 0.075, c1: '#facc15', c2: '#ca8a04' },
      ];
      for (const b of blossoms) {
        const g = ctx.createRadialGradient(w * b.x, h * b.y, 4, w * b.x, h * b.y, w * b.r);
        g.addColorStop(0, '#fff7ed');
        g.addColorStop(0.25, b.c1);
        g.addColorStop(1, b.c2);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(w * b.x, h * b.y, w * b.r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    id: 'sample-sunset',
    name: 'Golden Coastline',
    subtitle: 'Warm horizon, aqua sea & twilight sky',
    render: (ctx, w, h) => {
      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
      sky.addColorStop(0, '#1e1b4b');
      sky.addColorStop(0.38, '#7c3aed');
      sky.addColorStop(0.68, '#ec4899');
      sky.addColorStop(0.88, '#f97316');
      sky.addColorStop(1, '#fde047');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.58);

      // Sun disc
      const sun = ctx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.48, w * 0.16);
      sun.addColorStop(0, '#ffffff');
      sun.addColorStop(0.35, '#fef08a');
      sun.addColorStop(0.7, 'rgba(249, 115, 22, 0.5)');
      sun.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.48, w * 0.16, 0, Math.PI * 2);
      ctx.fill();

      // Ocean
      const sea = ctx.createLinearGradient(0, h * 0.56, 0, h);
      sea.addColorStop(0, '#0e7490');
      sea.addColorStop(0.35, '#0284c7');
      sea.addColorStop(0.75, '#1d4ed8');
      sea.addColorStop(1, '#090d16');
      ctx.fillStyle = sea;
      ctx.fillRect(0, h * 0.56, w, h * 0.44);

      // Sun reflection shimmer
      for (let i = 0; i < 24; i++) {
        const y = h * (0.58 + i * 0.017);
        const barW = w * (0.22 - i * 0.006);
        ctx.fillStyle = i < 8 ? 'rgba(254, 240, 138, 0.7)' : 'rgba(251, 146, 60, 0.45)';
        ctx.fillRect(w * 0.5 - barW / 2, y, barW, 4);
      }

      // Dark foreground silhouette headland
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.72);
      ctx.quadraticCurveTo(w * 0.24, h * 0.64, w * 0.44, h * 0.85);
      ctx.lineTo(w * 0.55, h);
      ctx.closePath();
      ctx.fill();
    },
  },
];

export async function generateSampleBlob(spec: SamplePhotoSpec): Promise<Blob> {
  const w = 1440;
  const h = 960;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    spec.render(ctx, w, h);
  }
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to create sample image.'));
      },
      'image/jpeg',
      0.92
    );
  });
}
