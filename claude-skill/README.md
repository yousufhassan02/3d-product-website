# 3D product websites and configurators: a Claude Code skill

Ask Claude Code for a 3D product website, or only a configurator, and get tested components instead of code written from memory. MIT License, made by Yousuf Hassan.

## Install

In Claude Code:

```
/plugin marketplace add yousufhassan02/3d-product-website
/plugin install 3d-product-configurator@3d-product-website
```

Or with the [Skills CLI](https://skills.sh), which also works for other coding agents:

```bash
npx skills add yousufhassan02/3d-product-website
```

Or copy it by hand, for all your projects:

```bash
mkdir -p ~/.claude/skills && cp -R 3d-product-configurator ~/.claude/skills/
```

For one project, copy the folder into that project's `.claude/skills/` instead. Start a new Claude Code session afterwards.

## Try it

A whole website with a configurator in it:

> Build a website for a desk lamp with a 3D configurator in it. Let people change the base finish and the shade colour, and lift the shade off.

Only the configurator:

> Build a 3D configurator for my product. The model is in public/models/product.glb.

Claude picks the skill up on its own, or you can type `/3d-product-configurator`.

The studio HDRI in `assets/` is from [Poly Haven](https://polyhaven.com) (CC0).
