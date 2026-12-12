# Dokan_Ghor React preview

Use Node.js 22.18+ and npm. Extract the archive and open the directory containing package.json.

    npm ci
    npm run dev

Visit the URL Vite prints (normally http://localhost:5182). Edit src/main.jsx for checkout, src/Management.jsx for other screens and src/shop.js for sample products and page names. Vite updates the preview on save.

Run npm test for unit tests, npm run build for production assets, and npm run preview to serve the built version. npm start also runs the development server.

Use demo and PIN 1234 for simulated login. Only use fictional data. Refresh clears records. The separate authenticated Spring app handles real permissions, QR printing and persistent shop data. This package is the interactive frontend demo only.
