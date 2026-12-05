// Web : pas de compression dans le navigateur — Bunny Stream optimise la vidéo après l'envoi
export function canCompress(): boolean { return false; }
export async function compressVideo(uri: string, _onProgress: (p: number) => void): Promise<string> { return uri; }
