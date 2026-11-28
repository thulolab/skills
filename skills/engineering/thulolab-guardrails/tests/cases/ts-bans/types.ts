export function unsafe(input: unknown, maybe: string | undefined) {
  const anything: any = input;
  const cast = input as string;
  const angle = <number>(input as unknown);
  const bang = maybe!;
  console.log(anything, cast, angle, bang);
  const constant = ['a'] as const;
  return constant;
}
