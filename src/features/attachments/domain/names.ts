export const ATTACHMENT_FOLDER = 'attachments';

const SAFE = /[^a-zA-Z0-9._-]/g;

export const extensionOf = (uri: string): string => {
  const name = uri.split('?')[0]?.split('/').pop() ?? '';
  const dot = name.lastIndexOf('.');

  return dot > 0 ? name.slice(dot).toLowerCase().replace(SAFE, '') : '.jpg';
};

export const attachmentName = (id: string, uri: string): string =>
  `${id}${extensionOf(uri)}`;

export const isPhoto = (name: string): boolean =>
  /\.(jpg|jpeg|png|webp|heic|gif)$/i.test(name);
