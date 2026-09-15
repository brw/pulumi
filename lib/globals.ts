declare global {
  var html: (strings: TemplateStringsArray, ...values: unknown[]) => string;
}

globalThis.html ??= String.raw;
