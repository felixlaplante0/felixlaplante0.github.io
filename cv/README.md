# CV source

This folder is not part of the published site. To update the CV, edit `main.tex`, then run from the repository root:

```sh
latexmk -cd -xelatex -outdir=build cv/main.tex && cp cv/build/main.pdf public/assets/cv.pdf
```
