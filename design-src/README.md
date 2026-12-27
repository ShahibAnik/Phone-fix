# 3D phone source

`phone3d.js` is the source of `site/assets/phone3d.js` (customer check-in, D036). This folder is not deployed.

Build from a folder with a copy of it: `npm i three@0.170.0 esbuild`, then
`npx esbuild phone3d.js --bundle --minify --target=es2020 --outfile=<repo>/site/assets/phone3d.js`,
and raise its `?v=` in `site/intake/index.html`.
