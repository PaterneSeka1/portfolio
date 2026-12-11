/**
 * Serializes structured data for a `<script type="application/ld+json">`.
 * JSON.stringify does not escape "<": a string containing "</script>" would
 * close the tag. "<", ">", "&" and the JS line separators are escaped as
 * unicode sequences, which stay valid JSON (audit S05).
 * @param {unknown} data
 */
export function serializeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
