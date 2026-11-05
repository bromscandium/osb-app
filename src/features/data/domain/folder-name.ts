export const folderName = (uri: string): string => {
  const tree = uri.split('/tree/')[1];

  if (tree) {
    const path = decodeURIComponent(tree.split('/')[0] ?? tree);
    const inside = path.slice(path.indexOf(':') + 1);

    if (inside.length > 0) return inside;
  }

  const decoded = decodeURIComponent(uri);

  return decoded.split(/[:/]/).filter(Boolean).pop() ?? decoded;
};
