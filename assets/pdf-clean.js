// Drops every object that the finished document no longer points to, so replaced content (for example the original
// page text after "Replace") cannot remain in the saved file as an orphan.
export function dropUnreferenced(PDFLib, doc) {
  const { PDFRef, PDFDict, PDFArray, PDFStream } = PDFLib;
  const context = doc.context;
  const seen = new Set();
  const stack = [];
  const visit = value => {
    if (value instanceof PDFRef) {
      if (seen.has(value.tag)) return;
      seen.add(value.tag);
      stack.push(context.lookup(value));
    } else if (value) stack.push(value);
  };
  const roots = [context.trailerInfo.Root, context.trailerInfo.Info, context.trailerInfo.Encrypt];
  roots.forEach(visit);
  while (stack.length) {
    const value = stack.pop();
    if (value instanceof PDFStream) stack.push(value.dict);
    else if (value instanceof PDFDict) for (const [, entry] of value.entries()) visit(entry);
    else if (value instanceof PDFArray) for (let i = 0; i < value.size(); i++) visit(value.get(i));
  }
  let removed = 0;
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!seen.has(ref.tag)) { context.delete(ref); removed++; }
  }
  return removed;
}
