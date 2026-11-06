type Part = string | { uri: string };

export const disk = new Map<string, Uint8Array>();
export const folders = new Set<string>();

const join = (parts: readonly Part[]): string =>
  parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');

const lastOf = (uri: string): string => uri.split('/').pop() ?? uri;

const asBytes = (content: Uint8Array | string): Uint8Array =>
  typeof content === 'string' ? new TextEncoder().encode(content) : content;

export class FakeFile {
  readonly uri: string;

  constructor(...parts: Part[]) {
    this.uri = join(parts);
  }

  get name(): string {
    return lastOf(this.uri);
  }

  get exists(): boolean {
    return disk.has(this.uri);
  }

  get size(): number | null {
    return disk.get(this.uri)?.length ?? null;
  }

  create(): void {
    disk.set(this.uri, new Uint8Array());
  }

  delete(): void {
    disk.delete(this.uri);
  }

  writeSync(content: Uint8Array | string): void {
    disk.set(this.uri, asBytes(content));
  }

  private held(): Uint8Array {
    const bytes = disk.get(this.uri);
    if (!bytes) throw new Error(`missing ${this.uri}`);
    return bytes;
  }

  bytes(): Promise<Uint8Array> {
    return Promise.resolve(this.held());
  }

  text(): Promise<string> {
    return Promise.resolve(this.textSync());
  }

  textSync(): string {
    return new TextDecoder().decode(this.held());
  }
}

export class FakeDirectory {
  readonly uri: string;

  constructor(...parts: Part[]) {
    this.uri = join(parts);
  }

  get name(): string {
    return lastOf(this.uri);
  }

  get exists(): boolean {
    return folders.has(this.uri);
  }

  create(): void {
    folders.add(this.uri);
  }

  delete(): void {
    const inside = `${this.uri}/`;
    folders.delete(this.uri);
    for (const uri of [...folders])
      if (uri.startsWith(inside)) folders.delete(uri);
    for (const uri of [...disk.keys()])
      if (uri.startsWith(inside)) disk.delete(uri);
  }

  list(): (FakeFile | FakeDirectory)[] {
    const inside = `${this.uri}/`;
    const direct = (uri: string) =>
      uri.startsWith(inside) && !uri.slice(inside.length).includes('/');

    return [
      ...[...folders].filter(direct).map((uri) => new FakeDirectory(uri)),
      ...[...disk.keys()].filter(direct).map((uri) => new FakeFile(uri)),
    ];
  }
}

export const fakeFileSystem = () => ({
  Directory: FakeDirectory,
  File: FakeFile,
  Paths: { document: 'doc', cache: 'cache' },
});

export const wipeDisk = (): void => {
  disk.clear();
  folders.clear();
  folders.add('cache');
};
