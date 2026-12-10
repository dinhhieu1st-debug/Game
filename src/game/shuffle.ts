const UINT32_RANGE = 0x1_0000_0000;

export function secureShuffle<T>(items: readonly T[], cryptoProvider: Pick<Crypto, 'getRandomValues'> = globalThis.crypto): T[] {
  if (!cryptoProvider?.getRandomValues) throw new Error('Secure randomness is unavailable.');
  const result = [...items];
  const word = new Uint32Array(1);

  for (let index = result.length - 1; index > 0; index--) {
    const bound = index + 1;
    const limit = Math.floor(UINT32_RANGE / bound) * bound;
    let value;
    do {
      cryptoProvider.getRandomValues(word);
      value = word[0];
    } while (value >= limit);
    const selected = value % bound;
    [result[index], result[selected]] = [result[selected], result[index]];
  }

  return result;
}
