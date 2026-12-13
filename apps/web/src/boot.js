// Keep the public shop separate from the authenticated CRM.
if (location.pathname === "/store") {
  import("./Store.tsx")
} else {
  import("./main.js")
}
