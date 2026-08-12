export const folderName = (uri: string): string => {
  const decoded = decodeURIComponent(uri);

  return decoded.split(/[:/]/).filter(Boolean).pop() ?? decoded;
};
