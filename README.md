# 3D product websites, free and open source

Show a product in 3D: a website that opens with it between two halves of a slogan, over a backdrop that moves. It turns, changes colour and comes apart as people scroll, with a configurator they can play with. Everything here is free under the MIT License.

**[Live Demo](https://3d-product-website-five.vercel.app)**

![A desk lamp website: the lamp turns, lifts its shade off and changes colour while the page scrolls, then a visitor picks colours in the configurator](media/demo-product-configurator.gif)

| Folder | What it is |
| --- | --- |
| [`3d-product-configurator`](3d-product-configurator) | A Next.js template. Add your `.glb` model, edit two config files, and you have the website above |
| [`claude-skill`](claude-skill) | A Claude Code skill that builds a site like this from one sentence |
| [`skill-demo`](skill-demo) | What the skill made from one prompt, unedited |
| [`media`](media) | Two short videos: the template, and how to use the skill |
| [`scripts`](scripts) | How the videos were recorded, and the script that copies the template's components into the skill |

## Start here

```bash
git clone https://github.com/yousufhassan02/3d-product-website.git
cd 3d-product-website
```

**With the template** (Node 22.18 or newer):

```bash
cd 3d-product-configurator
npm install
npm run dev
```

**With Claude Code:**

```
/plugin marketplace add yousufhassan02/3d-product-website
/plugin install 3d-product-configurator@3d-product-website
```

Or with the [Skills CLI](https://skills.sh), which also works for other coding agents:

```bash
npx skills add yousufhassan02/3d-product-website
```

Start a new session and ask:

> Build a website for a desk lamp with a 3D configurator in it.

## Credits

Made by **Yousuf Hassan**. Studio lighting from [Poly Haven](https://polyhaven.com) (CC0). The lamps are made-up products, modelled in code.

[MIT License](LICENSE)
