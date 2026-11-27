declare module 'qrcode' {
  interface QrOptions {
    width?: number;
    margin?: number;
    color?: { dark?: string; light?: string };
  }

  const QRCode: {
    toCanvas(canvas: HTMLCanvasElement, text: string, options?: QrOptions): Promise<void>;
    toDataURL(text: string, options?: QrOptions): Promise<string>;
  };

  export default QRCode;
}
