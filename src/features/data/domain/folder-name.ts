/**
 * The last part of a Storage Access Framework URI, which is the folder the
 * person actually picked. The whole URI is a percent-encoded content:// tree
 * that means nothing to anyone reading a toast.
 */
export const folderName = (uri: string): string => {
  const decoded = decodeURIComponent(uri);

  return decoded.split(/[:/]/).filter(Boolean).pop() ?? decoded;
};
