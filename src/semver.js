export function isNewer(server, local) {
  const s = String(server).split('.').map(Number);
  const l = String(local).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (s[i] > l[i]) return true;
    if (s[i] < l[i]) return false;
  }
  return false;
}
