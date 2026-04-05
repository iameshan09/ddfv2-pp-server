export function pickProperties<T extends object, K extends keyof T>(
  obj: T,
  props: K[],
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  props.forEach((prop) => {
    if (prop in obj) {
      result[prop] = obj[prop];
    }
  });
  return result;
}

type Schema = {
  [key: string]: 'string' | 'number' | 'boolean' | 'object' | 'function';
};

export function isOfType<T>(value: any, schema: Schema): value is T {
  if (typeof value !== 'object' || value === null) return false;

  for (const key in schema) {
    if (typeof value[key] !== schema[key]) {
      return false;
    }
  }

  return true;
}
