// The host screen's TV zoom (set by Host.svelte). Layout sizes that depend on the window height
// divide by it, because zoomed content sees a smaller "real" screen (always about 720px tall on a TV).
export const tv = $state({ z: 1 });
