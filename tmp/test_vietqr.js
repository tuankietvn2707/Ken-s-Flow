async function test() {
  const r = await fetch("https://img.vietqr.io/image/970422-12345678-compact2.png");
  const text = await r.text();
  console.log("SVG length:", text.length);
  const urls = text.match(/https?:\/\/[^\s"'<>]+/g) || [];
  console.log("URLs found in SVG:", urls);
  console.log("First 300 chars:", text.slice(0, 300));
}
test();
