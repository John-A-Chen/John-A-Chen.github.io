# CAD render tools

Scripts that produce the SolidWorks views used on the project pages.

### Render a batch

1. Open SolidWorks.
2. Open PowerShell in this folder.
3. Copy [jobs_all.json](jobs_all.json) to `my-jobs.json`.
4. Set the input and output paths in `my-jobs.json`.
5. Create the output folders listed in the job file.
6. Run `.\sw_render.ps1 -JobFile .\my-jobs.json`.

The script opens each CAD file read-only and saves the requested views as BMP files.

### Other tools

1. `sw_dismiss.ps1` runs alongside it and answers "No" to the CAM add-in's
   "Save changes?" prompt, which otherwise blocks the batch.
2. `sw_diag.ps1 -Paths ...` lists an assembly's components and whether each file
   was found. Use it when a render comes out empty: that means broken references,
   and the fix is to copy the assembly and its parts into one temporary folder.
3. `process_renders.py <renders_dir> <site_dir>` crops each BMP to the model and
   writes a PNG to `assets/images/projects/<slug>/cad/`.
4. `integrate_cad.py <site_dir>` sets each project's hero image, card images and
   grouped gallery entries in `data/projects.js`. It can be re-run.
