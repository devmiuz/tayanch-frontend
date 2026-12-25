/**
 * Lazy Agora Web SDK loader. Loaded from CDN at runtime (not a build-time
 * dependency) and ONLY when a real APP ID is configured; in dev mode the Room
 * shows a placeholder instead. This keeps the bundle lean and lets the portal
 * build/run with zero Agora setup while still doing real video when credentials
 * exist.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const SDK_URL = "https://download.agora.io/sdk/release/AgoraRTC_N-4.20.0.js";
let sdkPromise: Promise<any> | null = null;

function loadSdk(): Promise<any> {
  const w = window as any;
  if (w.AgoraRTC) return Promise.resolve(w.AgoraRTC);
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SDK_URL;
      s.async = true;
      s.onload = () => resolve((window as any).AgoraRTC);
      s.onerror = () => reject(new Error("Agora SDK yuklab bo'lmadi"));
      document.head.appendChild(s);
    });
  }
  return sdkPromise;
}

export interface JoinOptions {
  appId: string;
  channel: string;
  token: string;
  uid: number;
  localEl: HTMLElement;
  remoteEl: HTMLElement;
  /** The candidate entered or left the room. */
  onPeer: (present: boolean) => void;
}

export interface AgoraHandles {
  leave: () => Promise<void>;
  toggleMic: (on: boolean) => void;
  toggleCam: (on: boolean) => void;
}

export async function joinChannel(opts: JoinOptions): Promise<AgoraHandles> {
  const AgoraRTC = await loadSdk();
  const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });

  client.on("user-published", async (user: any, mediaType: string) => {
    await client.subscribe(user, mediaType);
    if (mediaType === "video") user.videoTrack?.play(opts.remoteEl);
    if (mediaType === "audio") user.audioTrack?.play();
  });

  client.on("user-joined", () => opts.onPeer(true));
  client.on("user-left", () => opts.onPeer(false));

  await client.join(opts.appId, opts.channel, opts.token, opts.uid);
  const [micTrack, camTrack] = await AgoraRTC.createMicrophoneAndCameraTracks();
  camTrack.play(opts.localEl);
  await client.publish([micTrack, camTrack]);

  return {
    leave: async () => {
      camTrack.stop();
      camTrack.close();
      micTrack.stop();
      micTrack.close();
      await client.leave();
    },
    toggleMic: (on: boolean) => micTrack.setEnabled(on),
    toggleCam: (on: boolean) => camTrack.setEnabled(on),
  };
}
