export function sql(strings, ...values) {
  let text = '';
  const params = [];
  for (let index = 0; index < strings.length; index += 1) {
    text += strings[index];
    if (index < values.length) {
      params.push(values[index]);
      text += `$${params.length}`;
    }
  }
  return { text, values: params };
}
