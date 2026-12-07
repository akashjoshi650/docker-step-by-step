::: learn
- How an image is built from **layers**, one per Dockerfile instruction
- What the **container layer** is, and why the image itself never changes
- How Docker **caches** layers, and when the cache breaks
- Why `npm install` ran again on every code change, and the one-line fix
- The big picture: code → image → many containers
:::

In the last station, every change to `server.js` meant running `docker build .` again, and every build ran `npm install` again. That's slow, and it's a waste. To see why it happens (and fix it), you need one idea: **images are made of layers**.

## Images are built in layers

Each instruction in a Dockerfile (`FROM`, `WORKDIR`, `COPY`, `RUN`…) creates **one layer**: a snapshot of what that step changed. The image is those layers **stacked on top of each other**.

```dockerfile
FROM node                # layer 1: the node base image (itself made of layers)
WORKDIR /node-app        # layer 2: the /node-app folder
COPY . /node-app         # layer 3: my code
RUN npm install          # layer 4: node_modules
```

The finished image is **read-only**. Once built, its layers never change.

## A container is based on an image

When you start a container, Docker doesn't copy the image. It puts **one thin, extra layer** on top: the **container layer**, which is **read-write**.

| Layer | Who owns it | Can it change? |
|---|---|---|
| Container layer | One container | **Yes**: every file the running app writes goes here |
| Image layers (instruction 1, 2, 3…) | The image, shared by all its containers | **No**: read-only |

That explains things you've already seen:

- **Many containers from one image are cheap.** They all share the same image layers; each only adds its own small container layer.
- **Writing a file inside a container never changes the image.** It lands in that container's own layer.
- **Removing a container deletes its container layer**, and with it everything the container wrote.

[[demo:layerstack]]

::: analogy Think of it like a printed form
The image is a **printed form**, the same for everybody. Each container gets its **own copy with a sheet of tracing paper on top**: you can write anything on the tracing paper, but the printed form underneath stays untouched. Throw the tracing paper away and the form is still clean.
:::

## Layers are cached

When you run `docker build .`, Docker remembers each layer it built. On the next build it checks every instruction from the top:

- **Nothing changed for this step?** Reuse the saved layer. You'll see **`CACHED`** next to the step, and it takes no time.
- **Something changed?** Rebuild this layer, **and every layer after it**, even if those later steps didn't change themselves.

How does Docker know something changed? For `COPY`, it compares the **files** being copied. For `RUN`, it compares the **command text** (and the layers underneath).

::: key The rule to remember
As soon as one layer changes, **every instruction after it runs again**. The cache only helps **up to the first change**.
:::

## The problem: npm install runs on every code change

Look at the original Dockerfile again:

```dockerfile
FROM node
WORKDIR /node-app
COPY . /node-app       # copies ALL files, including server.js
RUN npm install
EXPOSE 80
CMD ["node", "server.js"]
```

Change one line in `server.js` and rebuild:

1. `FROM` and `WORKDIR`: **cached**.
2. `COPY . /node-app`: a file in the folder changed, so **this layer is rebuilt**.
3. `RUN npm install`: it comes after a changed layer, so it **runs again**, downloading every package again, even though `package.json` didn't change at all.

So every tiny code change pays for a full `npm install`. With a real project, that's minutes per build.

## The fix: copy package.json first

Split the copy in two. First copy **only `package.json`**, run `npm install`, and **then** copy the rest of the code:

```dockerfile
FROM node

WORKDIR /node-app

COPY package.json /node-app/

RUN npm install

COPY . /node-app

EXPOSE 80

CMD ["node", "server.js"]
```

Now change `server.js` and rebuild:

1. `FROM`, `WORKDIR`: **cached**.
2. `COPY package.json`: `package.json` didn't change, so **cached**.
3. `RUN npm install`: everything above it is cached, so **cached** too.
4. `COPY . /node-app`: the code changed, so **only this step** (and the ones after it) runs.

`npm install` only runs again when **`package.json` itself changes**, which is exactly when you *want* it to.

Try both Dockerfiles:

[[demo:buildcache]]

::: tip The general rule for any Dockerfile
Put the things that **change rarely** at the **top** (base image, installing dependencies) and the things that **change often** at the **bottom** (your source code). The same trick works for Python (`requirements.txt` then `pip install`), Java, Go and so on.
:::

::: warn Still need to rebuild after code changes
The cache makes rebuilding **fast**, but you still have to run `docker build .` (and start a new container) to see code changes. The image is a snapshot taken at build time. Later stations show how to see changes live while developing.
:::

## Images and containers: the big picture

Putting everything so far together:

<div class="diagram"><svg viewBox="0 0 640 300" role="img" aria-label="Your code goes into an image together with its environment. Many containers are started from that one image, each running the same code and environment.">
<g font-family="Figtree,sans-serif" font-size="14" text-anchor="middle">
<rect x="10" y="215" width="130" height="50" rx="10" fill="var(--soft2)" stroke="var(--line)" stroke-width="2"/>
<text x="75" y="245" font-weight="700" fill="var(--ink)">My code</text>
<text x="75" y="290" font-size="12.5" fill="var(--muted)">server.js, package.json…</text>
<path d="M140 240 H190 V165" fill="none" stroke="var(--amber)" stroke-width="3" marker-end="url(#ah)"/>
<text x="232" y="232" font-size="12.5" fill="var(--muted)">docker build</text>
<rect x="190" y="40" width="190" height="125" rx="14" fill="color-mix(in srgb,var(--amber) 14%,var(--bg))" stroke="var(--amber)" stroke-width="2.5"/>
<text x="285" y="66" font-weight="800" fill="var(--ink)">Image (read-only)</text>
<rect x="210" y="80" width="150" height="34" rx="8" fill="var(--bg)" stroke="var(--line)"/><text x="285" y="102" fill="var(--ink)">My code</text>
<rect x="210" y="120" width="150" height="34" rx="8" fill="var(--bg)" stroke="var(--line)"/><text x="285" y="142" fill="var(--ink)">Environment</text><text x="285" y="184" font-size="12.5" fill="var(--muted)">environment = Node, npm, packages</text>
<path d="M380 102 H430 V60 H452 M430 102 V200 H452" fill="none" stroke="var(--blue)" stroke-width="3"/>
<path d="M446 54 L458 60 L446 66 Z M446 194 L458 200 L446 206 Z" fill="var(--blue)"/>
<text x="410" y="150" font-size="12.5" fill="var(--muted)" transform="rotate(-90 410 150)">docker run</text>
<rect x="460" y="15" width="170" height="95" rx="14" fill="color-mix(in srgb,var(--blue) 10%,var(--bg))" stroke="var(--blue)" stroke-width="2.5"/>
<text x="545" y="40" font-weight="800" fill="var(--ink)">Container 1 (running)</text>
<text x="545" y="66" fill="var(--ink)">My code</text><text x="545" y="88" fill="var(--ink)">Environment</text>
<rect x="460" y="155" width="170" height="95" rx="14" fill="color-mix(in srgb,var(--blue) 10%,var(--bg))" stroke="var(--blue)" stroke-width="2.5"/>
<text x="545" y="180" font-weight="800" fill="var(--ink)">Container 2 (running)</text>
<text x="545" y="206" fill="var(--ink)">My code</text><text x="545" y="228" fill="var(--ink)">Environment</text>
</g>
<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="var(--amber)"/></marker></defs>
</svg></div>

1. **My code** (plus a Dockerfile) is the starting point.
2. **`docker build`** packs the code **and the environment it needs** (Node, npm, the installed packages) into an **image**. The image is a read-only **template**: it doesn't run by itself.
3. **`docker run`** starts a **container** from the image. A container is the **running unit**: the code executing inside its environment.
4. You can start **as many containers as you like from one image**. Each one runs the same code in the same environment, shares the image's layers, and only adds its own small read-write layer.

::: key Image vs container in one line
**Image** = the blueprint (code + environment, read-only, built once). **Container** = a running instance of that blueprint (start, stop, remove, as many as you need).
:::

::: quiz
? What does each instruction in a Dockerfile create?
- A new container
+ A new image layer
- A new image
> The image is the stack of all those layers.
? Where does a file go when the running app writes it inside a container?
- Into the top image layer
+ Into that container's own read-write container layer
- Back into your project folder
> Image layers are read-only. Each container gets its own writable layer, deleted along with the container.
? In the original Dockerfile, why does changing `server.js` make `npm install` run again?
- npm always runs on every build
+ `COPY . /node-app` changes, and every instruction after a changed layer is rebuilt
- Docker deletes node_modules after each build
> The cache only helps up to the first changed layer.
? With the optimised Dockerfile, when does `npm install` run again?
- On every build
- Whenever any file changes
+ Only when `package.json` changes (or something before it)
> `COPY package.json` is the only thing `RUN npm install` depends on, so code changes don't break its cache.
:::

::: remember
- Every Dockerfile instruction = one **read-only image layer**.
- A container adds one **read-write container layer** on top; deleting the container deletes it.
- Docker **caches** layers. After the first changed layer, **everything below runs again**.
- Copy `package.json` and run `npm install` **before** copying the rest of the code, so code changes don't reinstall packages.
- Rarely-changing steps at the top, often-changing steps at the bottom.
:::
