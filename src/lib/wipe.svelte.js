// Shared with the host screen: while a color wipe slides in, the new screen stays hidden,
// so the next question never shows before the wipe has covered the old one.
export const wipe = $state({ hide: false });
