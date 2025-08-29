# Map Creation Instructions

## 1. Map Editor [Tiled](https://www.mapeditor.org/)

**Tiled** is a 2D level editor, with a style similar to a mini version of Photoshop. It is simple and easy to use, licensed under Apache/BSD/GPL, among others. Its main functionality is to edit various forms of tile maps. It supports orthogonal, isometric, staggered isometric, and staggered hexagonal layers. It also supports object layers, allowing free placement of images and text, used to annotate levels with dialogs/guidance text and more. Custom map or tileset formats can be added through plugins, extend Tiled using JavaScript, tile stamping, tile animation support, and tile collision editor.

## 2. Editing the Map

- A layer named Collisions is mandatory, representing areas characters cannot enter.
- A layer named ViewObstructions serves as a vision-blocking layer.

<img src="./assets/1.png" style="width: 60%; height: auto;">

## 3. Configure Preferences

- In export options, embedding tileset must be checked.

<img src="./assets/2.png" style="width: 60%; height: auto;">

## 4. Export Map Data .tmj File

- Choose the export as option.

<img src="./assets/3.png" style="width: 60%; height: auto;">

- Export in the JSON map files format.
- The exported file name must be map.tmj.

<img src="./assets/4.png" style="width: 60%; height: auto;">

## 5. Export Tileset .png Files

- Open the folder containing the used tileset.

<img src="./assets/5.png" style="width: 60%; height: auto;">

- Find the used tileset .png files inside the tile-sets.

<img src="./assets/6.png" style="width: 60%; height: auto;">

<img src="./assets/7.png" style="width: 60%; height: auto;">

## 6. Packaging .zip File

- Place the used tileset .png files and map.tmj file in the root directory of the compressed file.
- There are no restrictions on the name of the compressed file, .zip format is supported.

<img src="./assets/8.png" style="width: 60%; height: auto;">

```
data.zip
  |- map.tmj  # Must have
  |- aaa.png  # Do not rename, specified in map.tmj data
  |- bbb.png
  |- ...
```

## 7. Notes

- When naming tilesets images, try not to use characters other than English letters, underscores, and numbers.
- The Collisions layer is mandatory.

## 8. Sample Compressed Package

[demo.zip](./assets/demo.zip)
