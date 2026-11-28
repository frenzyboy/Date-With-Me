/* =========================================================
   LinkData: packs a creator's content into the link and back.
   The link looks like  …/booking/#c=z<base64url of deflated JSON>
   ("j" instead of "z" = not compressed, for browsers without CompressionStream).
   Used by the creator page (encode) and the booking layout (decode).
   Nothing is sent anywhere: everything lives in the link itself.
   ========================================================= */
const LinkData = {
  MAX: 30000,   // longest #c= value we accept (characters)

  toB64(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  fromB64(s) {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(bin, c => c.charCodeAt(0));
  },
  async pipe(bytes, stream) {
    const out = new Blob([bytes]).stream().pipeThrough(stream);
    return new Uint8Array(await new Response(out).arrayBuffer());
  },

  async encode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === "function") {
      return "z" + LinkData.toB64(await LinkData.pipe(bytes, new CompressionStream("deflate-raw")));
    }
    return "j" + LinkData.toB64(bytes);
  },

  async decode(str) {
    if (!str || str.length > LinkData.MAX) throw new Error("link data missing or too long");
    let bytes = LinkData.fromB64(str.slice(1));
    if (str[0] === "z") bytes = await LinkData.pipe(bytes, new DecompressionStream("deflate-raw"));
    else if (str[0] !== "j") throw new Error("unknown link format");
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if (!obj || typeof obj !== "object" || obj.v !== 1) throw new Error("unknown link version");
    return obj;
  },

  // The #c= value of a link or of the current page ("" when there is none)
  fromHash(hash = location.hash) {
    const m = /[#&]c=([A-Za-z0-9_-]+)/.exec(hash);
    return m ? m[1] : "";
  }
};
