::: learn
- What the small Node.js app in this section does, file by file
- Why we start from a ready-made **base image** like `node` from Docker Hub
- What each command does: `docker run`, `-it`, `ps`, `ps -a`, `build`, `stop`
- Why the app isn't reachable at first, and how `-p 80:80` fixes it
- Why `EXPOSE` is optional, and how to type short IDs
:::

In this station we take a tiny Node.js app and put it in a container. Along the way you meet the two core ideas of Docker: **images** (the package) and **containers** (a running copy of that package).

## 1. The starting project: a simple Node.js app

The project folder looks like this:

```text
nodejs-app-starting-setup/
├── Dockerfile
├── package.json
├── server.js
└── public/
    └── styles.css
```

It's a one-page **"My Course Goal"** website built with **Express**:

- **`package.json`** lists what the app needs: `express` (the web server) and `body-parser` (reads form data).
- **`public/styles.css`** is the page's styling. Express serves it as a static file.
- **`server.js`** is the app itself. It keeps one variable, `userGoal`, shows it on the page, and has a form to change it.

Here's my full code.

### `package.json`

```json
{
  "name": "docker-complete",
  "version": "1.0.0",
  "description": "",
  "main": "server.js",
  "author": "Maximilian Schwarzmüller / Academind GmbH",
  "license": "MIT",
  "dependencies": {
    "express": "^4.17.1",
    "body-parser": "1.19.0"
  }
}
```

`dependencies` is the list `npm install` reads. In Docker, that happens at the `RUN npm install` step.

### `server.js`

```javascript
const express = require('express');
const bodyParser = require('body-parser');

const app = express();

let userGoal = 'Learn Docker!';

app.use(
  bodyParser.urlencoded({
    extended: false,
  })
);

app.use(express.static('public'));

app.get('/', (req, res) => {
  res.send(`
    <html>
      <head>
        <link rel="stylesheet" href="styles.css">
      </head>
      <body>
        <section>
          <h2>My Course Goal</h2>
          <h3>${userGoal}</h3>
        </section>
        <form action="/store-goal" method="POST">
          <div class="form-control">
            <label>Course Goal</label>
            <input type="text" name="goal">
          </div>
          <button>Set Course Goal</button>
        </form>
      </body>
    </html>
  `);
});

app.post('/store-goal', (req, res) => {
  const enteredGoal = req.body.goal;
  console.log(enteredGoal);
  userGoal = enteredGoal;
  res.redirect('/');
});

app.listen(80);
```

What each part does:

- **`require('express')` and `require('body-parser')`** load the two packages from `package.json`.
- **`let userGoal = 'Learn Docker!'`** is the goal shown on the page. It lives **only in the server's memory**, so it resets whenever the server restarts.
- **`bodyParser.urlencoded(...)`** lets the server read what's typed into the form.
- **`express.static('public')`** serves the files in `public/`, so the page can load `styles.css`.
- **`app.get('/')`** answers a visit to the home page: it sends back the HTML with the current goal and the form.
- **`app.post('/store-goal')`** runs when the form is submitted: it logs the new goal, saves it in `userGoal` and sends the browser back to `/`.
- **`app.listen(80)`** starts the server on **port 80**.

### `public/styles.css`

```css
html {
  font-family: sans-serif;
}

body {
  margin: 0;
}

section,
form {
  padding: 1rem;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.26);
  margin: 2rem auto;
  max-width: 40rem;
}

.form-control {
  margin: 0.5rem 0;
}

input {
  font: inherit;
}

input,
label {
  display: block;
}

label {
  font-weight: bold;
  margin-bottom: 0.5rem;
}

button {
  background-color: #2f005a;
  border: 1px solid #2f005a;
  color: white;
  cursor: pointer;
  padding: 0.5rem 1.5rem;
}

button:hover,
button:active {
  background-color: #50005a;
  border-color: #50005a;
}
```

Only styling: cards with a shadow, and the purple button.

To run this **without** Docker, you'd need Node.js installed, then `npm install` and `node server.js`. The whole point of this section is to run it **without installing Node on your computer at all**: Docker brings Node with it.

::: key Remember this number: 80
The app listens on **port 80**. That detail is the reason for the problem in the last section of this page.
:::

## 2. Why start from the `node` image?

To run a Node app, a container needs a small operating system plus Node.js and npm. You *could* build that yourself, but you don't have to: **Docker Hub** (hub.docker.com), Docker's public library of images, has an **official `node` image** with all of it ready.

That ready-made starting point is called a **base image**. Your own image is built *on top of* it with the first line of your Dockerfile: `FROM node`.

::: analogy Think of it like ready-made dough
To make a pizza you don't grow wheat and mill flour. You start from ready-made dough and add your own toppings. The `node` image is the dough (Linux + Node + npm). Your code and `npm install` are the toppings.
:::

Why use a base image from Docker Hub:

- **No setup work:** Node and npm are already installed and configured.
- **Official and maintained:** the Node.js team and Docker keep it updated with security fixes.
- **Same everywhere:** your laptop, a friend's laptop and a server all start from exactly the same base.
- **Pick a version:** `node` means the latest version; you can pin one, like `node:20` or `node:20-alpine` (a much smaller image).
- **Saves space:** if ten of your images use `FROM node`, Docker stores the node part only once.

## 3. The commands, one by one

### `docker run node`

```bash
docker run node
```

**What it does:** creates and starts a **new container** from the `node` image.

- The first time, Docker doesn't have the image yet, so it says *Unable to find image 'node:latest' locally* and **downloads (pulls) it** from Docker Hub. Next time it uses the local copy.
- The container runs the image's default command, which is the **Node REPL** (the interactive `>` prompt where you type JavaScript).

**What you see:** almost nothing, and you're back at your prompt. That's normal. The REPL needs a terminal to talk to, and we didn't give it one, so it finishes straight away and the container **stops**. It isn't deleted, just stopped (you'll find it with `docker ps -a`).

### `docker run -it node`

```bash
docker run -it node
```

**What it does:** the same as before, but now you can **talk to** the container:

- **`-i`** (interactive) keeps the input open, so what you type reaches the container.
- **`-t`** (tty) gives the container a terminal, so you get a proper prompt.

**What you see:** `Welcome to Node.js v…` and a `>` prompt. That's Node running **inside the container**. Type `1 + 1` and you get `2`. The Node version here comes from the image, not from your computer (you don't even need Node installed). Leave with `.exit` or by pressing **Ctrl+C twice**, and the container stops.

::: tip -it is two flags
`-it` is short for `-i -t`. You'll use it whenever you want to work *inside* a container from your terminal.
:::

### `docker ps -a`

```bash
docker ps -a
```

**What it does:** lists **all** containers, running **and** stopped (`-a` = all).

**What you see:** one row per container: `CONTAINER ID`, `IMAGE`, `COMMAND`, `CREATED`, `STATUS` (like `Up 2 minutes` or `Exited (0) 5 minutes ago`), `PORTS` and `NAMES`. Notice that **every `docker run` made a brand-new container**. If you didn't give a name, Docker makes up a funny one, like `condescending_wozniak`.

### The Dockerfile: the recipe for *our* image

Running plain `node` is nice, but we want **our app** inside. So we write a `Dockerfile`, a text file of steps to build our own image:

```dockerfile
FROM node

WORKDIR /node-app

COPY . /node-app

RUN npm install

EXPOSE 80

CMD ["node", "server.js"]
```

Each line is an **instruction**: a keyword in capitals followed by its arguments. Docker reads them **from top to bottom**. Here's what every one does.

#### `FROM node`: the starting point

Every Dockerfile begins with `FROM`. It names the **base image** to build on, here the official `node` image from Docker Hub (Linux + Node.js + npm). If you don't have it locally, Docker downloads it during the build. Everything after this line is added **on top of** it.

#### `WORKDIR /node-app`: the working folder

Sets the **current folder inside the image** (like running `cd /node-app`). If the folder doesn't exist, Docker creates it. Every instruction after it (`COPY`, `RUN`, `CMD`) runs **inside this folder**, and so does the container when it starts.

Without `WORKDIR`, everything would run in the root folder `/`, mixed in with Linux's own files, and `npm install` would put `node_modules` there too.

#### `COPY . /node-app`: put your code into the image

`COPY` takes two paths: **`COPY <source> <destination>`**.

| Part | Meaning |
|---|---|
| first `.` | The **source** on your computer: everything in the folder you build from (the *build context*, the `.` in `docker build .`), so `server.js`, `package.json`, `public/` and the Dockerfile itself |
| `/node-app` | The **destination inside the image** |

Because `WORKDIR` already made `/node-app` the current folder, you could also write `COPY . .` (from here, to the current folder inside the image). Writing the full path just makes it clearer.

::: tip Keep files out with .dockerignore
A `.dockerignore` file (same idea as `.gitignore`) lists things `COPY` should skip, like `node_modules` or `.git`. You'll meet it properly in a later station.
:::

#### `RUN npm install`: run a command while building

`RUN` executes a command **inside the image, during `docker build`**, and saves the result as part of the image. Here `npm install` reads `package.json` (already copied in) and installs `express` and `body-parser` into `/node-app/node_modules`. So the finished image already contains everything the app needs.

You can have as many `RUN` lines as you need, for example `RUN apt-get install …` to add system tools.

#### `EXPOSE 80`: document the port

Says that the app inside **listens on port 80** (because `server.js` does `app.listen(80)`). It's **documentation only**: it doesn't open or publish anything. You still need `-p` when you run the container. (Section 4 below explains this.)

#### `CMD ["node", "server.js"]`: what to run when a container starts

`CMD` is **not** run during the build. It's saved in the image as the **default command for every container** started from it. When you `docker run` the image, Docker goes to `WORKDIR` (`/node-app`) and runs `node server.js`, starting the Express server.

- Write it as a **list** of strings: the program first, then each argument (`["node", "server.js"]`, not `"node server.js"`).
- A Dockerfile has only **one** `CMD`. If you write several, the last one wins.
- If the image has no `CMD`, it uses the base image's command. For `node` that's the Node REPL, which is exactly what `docker run node` started earlier.

| Instruction | When it runs | What it does here |
|---|---|---|
| `FROM` | `docker build` | Start from the `node` image |
| `WORKDIR` | `docker build` (and sets the folder for the container) | Create and switch to `/node-app` |
| `COPY` | `docker build` | Copy the project into `/node-app` |
| `RUN` | `docker build` | Install the npm packages |
| `EXPOSE` | never: it's a note | Document port 80 |
| `CMD` | **`docker run`**, every time a container starts | Start `node server.js` |

Now click each line below to see the same thing interactively, and **when** each line runs:

[[demo:dockerfile]]

::: warn RUN vs CMD
**`RUN`** happens **once, while building the image** (installing packages). **`CMD`** happens **every time a container starts** (starting the server). If you wrote `RUN node server.js`, the build would just start the server and hang there.
:::

### `docker build .`

```bash
docker build .
```

**What it does:** **builds an image** by following the Dockerfile step by step.

- The **`.`** means "this folder". It tells Docker where to find the `Dockerfile` and which files `COPY` is allowed to copy (this folder is called the **build context**). Run it from inside the project folder.
- Docker pulls `node` if needed, then runs each line: makes `/node-app`, copies your files, runs `npm install`, and saves `CMD` for later.

**What you see:** each step as it runs, then a line ending in the new image's ID, like `sha256:609987c…`. That ID is how you refer to the image (for now; later you'll give images names with `-t`).

### `docker run 609987c`

```bash
docker run 609987c
```

**What it does:** starts a **new container from our own image**. You don't need the full ID: the first few characters are enough, as long as no other image starts with them.

The container runs the image's `CMD`, so `node server.js` starts and the Express server is now running **inside the container**.

**What you see:** the terminal looks stuck. It isn't: it's **attached** to the running server, which never "finishes" because a web server keeps waiting for visitors. Leave it running and open a **second terminal** for the next commands.

### `docker ps`

```bash
docker ps
```

**What it does:** lists only the containers that are **running right now** (no `-a`).

**What you see:** the container from our image with `STATUS Up …`, and its made-up name, here `condescending_wozniak`. Notice that the **`PORTS`** column says `80/tcp` but has **no arrow** to anything on your computer. Keep that in mind for section 4.

### `docker stop condescending_wozniak`

```bash
docker stop condescending_wozniak
```

**What it does:** **stops** a running container. You can use its **name** (from `docker ps`) or its **ID**.

- Docker politely asks the app to shut down. If it doesn't stop within **10 seconds**, Docker forces it. That's why this can take a few seconds with our Node server.
- The container is **stopped, not deleted**. It now shows in `docker ps -a` as `Exited`, and `docker start condescending_wozniak` would start it again.

**What you see:** the container's name printed back, and in your first terminal the "stuck" `docker run` finally returns to the prompt.

## Summary of the commands

| Command | What it does |
|---|---|
| `docker run node` | New container from the `node` image (pulls it the first time). Exits right away: no terminal |
| `docker run -it node` | Same, but interactive with a terminal: you get the Node `>` prompt inside the container |
| `docker ps` | Lists **running** containers |
| `docker ps -a` | Lists **all** containers, including stopped ones |
| `docker build .` | Builds an image from the `Dockerfile` in this folder; prints the image ID |
| `docker run 609987c` | New container from our image (short ID is enough); runs the `CMD` |
| `docker stop <name or id>` | Stops a running container (it's kept, not deleted) |
| `docker run -p 80:80 <id>` | Same, but **publishes** port 80 so your browser can reach the app |

## 4. Why can't I open the app? `docker run -p 80:80`

With the container running, you open `http://localhost` in your browser and get **"This site can't be reached"**. But the server is running! What's wrong?

**A container is isolated.** It has its own little network. The app listens on port 80 **inside the container**, but nothing connects port 80 **on your computer** to it. And `EXPOSE 80` in the Dockerfile doesn't do that: it's only a note for humans.

The fix is to **publish** the port when you start the container:

```bash
docker run -p 80:80 609987c
```

**`-p 80:80`** means **`-p <port on your computer>:<port inside the container>`**: "when something visits port 80 on my computer, forward it to port 80 in the container." Now `http://localhost` shows **My Course Goal**.

The two numbers don't have to match. With `-p 3000:80`, the app still listens on 80 inside, but you open `http://localhost:3000`. Try all three ways:

[[demo:ports]]

::: analogy Think of it like a flat's intercom
The app lives in flat 80 inside a closed building (the container). Visitors at the main gate (your computer) can't reach it on their own. `-p 3000:80` is the security guard's rule: "anyone who asks for 3000 at the gate, connect them to flat 80."
:::

::: tip Get your terminal back with -d
`docker run -p 80:80 -d 609987c` runs the container **detached** (in the background), so your terminal is free right away. Stop it later with `docker stop <name>`.
:::

## 5. Two small but useful facts

### EXPOSE is optional, but keep it

`EXPOSE 80` in the Dockerfile **doesn't open anything**. It's documentation: it tells anyone reading the Dockerfile (and tools that inspect the image) "the app in here listens on port 80".

- **Required:** `-p` when you run the container. Without it, the browser can't reach the app, with or without `EXPOSE`.
- **Optional:** `EXPOSE` in the Dockerfile. The app works the same if you delete that line.

So why keep it? It's a **best practice**: whoever uses your image (including you in three months) can see straight away which port to publish with `-p`, without reading `server.js`.

| | Opens the port to your computer? | Needed? |
|---|---|---|
| `EXPOSE 80` (Dockerfile) | No, it's only a note | No, but good practice |
| `-p 80:80` (docker run) | Yes | Yes, to reach the app |

### You don't need the full ID

Wherever a Docker command takes an ID, you can type **just the first few characters**, as long as they match **only one** image or container.

```bash
docker run 609987c      # the start of the image ID
docker run 609          # shorter still, if no other image ID starts with 609
docker run 6            # works too, if it's the only image ID starting with 6
```

This works for **every** command that takes an ID: `docker run`, `docker stop`, `docker start`, `docker rm`, `docker rmi` and the rest. Container names (like `condescending_wozniak`) can't be shortened this way, but you can always use the container's short ID instead.

::: warn If the start isn't unique
If two IDs begin with the same characters, Docker can't tell which one you mean and gives an error. Just type one or two more characters.
:::

## 6. The full flow, start to finish

Here's everything together, from the project folder to a running app. Each step uses my code from section 1.

**Step 1: go to the project folder.** The build needs the `Dockerfile` and the code in the current folder.

```bash
cd "1. nodejs-app-starting-setup"
```

**Step 2: build the image.** Docker starts from `node`, creates `/node-app`, copies `server.js`, `package.json` and `public/` in, and runs `npm install`. At the end it prints the image ID.

```bash
docker build .
```

**Step 3 (optional): check the image exists.** It has no name yet (`<none>`), so we use its ID.

```bash
docker images
```

**Step 4: run a container with the port published.** The container runs `node server.js`, and `-p 80:80` connects your computer's port 80 to the container's port 80. The terminal stays attached to the server.

```bash
docker run -p 80:80 609987c
```

**Step 5: open the app.** Go to `http://localhost`. You see **My Course Goal: Learn Docker!**. Type a new goal and press **Set Course Goal**. The page updates, and the first terminal prints the new goal (that's the `console.log` in `server.js`).

**Step 6: in a second terminal, look at the running container.** The `PORTS` column now shows `0.0.0.0:80->80/tcp`: the connection that `-p` created.

```bash
docker ps
```

**Step 7: stop it.** Refresh the browser and the site is gone.

```bash
docker stop condescending_wozniak
```

**Step 8: start it again.** The same container comes back, with its port mapping. But the goal is back to **Learn Docker!**: it was only stored in the server's memory (`let userGoal`), and the restart cleared it.

```bash
docker start condescending_wozniak
```

Click through the same flow here. The browser on the right is a working copy of the app:

[[demo:fullflow]]

::: key What happened, in one line
**Code + Dockerfile → `docker build` → image → `docker run -p` → container → browser.** And anything kept only in a container's memory or files can be lost, which is the problem volumes solve later.
:::

::: quiz
? Why does `docker run node` seem to do nothing and exit straight away?
- The node image failed to download
+ Its default command is the Node REPL, which ends at once because no interactive terminal was attached
- Docker needs a Dockerfile to run anything
> Add `-it` to keep input open and give it a terminal: `docker run -it node`.
? What is the difference between `docker ps` and `docker ps -a`?
+ `docker ps` shows only running containers; `-a` also shows stopped ones
- `docker ps -a` shows images as well as containers
- There is no difference
> Stopped containers aren't deleted, so they only show up with `-a`.
? Which Dockerfile line runs **every time a container starts**?
- `RUN npm install`
- `COPY . /node-app`
+ `CMD ["node", "server.js"]`
> RUN, COPY, WORKDIR and FROM happen during `docker build`. CMD is saved and runs when a container starts.
? The Dockerfile has `EXPOSE 80`. Why can't you open `http://localhost` without `-p`?
- EXPOSE only works on Linux
+ EXPOSE is only a note; the port must be published with `-p` when you run the container
- Port 80 is blocked by Docker
> Containers are isolated. `-p host:container` connects a port on your computer to a port in the container.
? You run `docker run -p 3000:80 609987c`. Which URL opens the app?
- `http://localhost:80`
+ `http://localhost:3000`
- `http://localhost:3080`
> The left number is your computer's port, the right one is the container's port.
? You have two images, `609987c…` and `6b21f0a…`. Which of these works?
- `docker run 6`
+ `docker run 60`
- Neither: you must type the full ID
> `6` matches both images, so Docker can't choose. `60` matches only one, so it's enough.
:::

::: remember
- A **base image** like `node` from Docker Hub gives you Linux + Node ready-made; your Dockerfile builds on it with `FROM node`.
- `docker run` always makes a **new** container. `-it` lets you interact with it.
- `docker build .` turns the Dockerfile into an **image** and prints its ID.
- **RUN** = at build time. **CMD** = every time a container starts.
- `docker ps` = running containers; `docker ps -a` = all of them. `docker stop` stops a container but keeps it.
- `EXPOSE` is just a note (optional, but good practice). **`-p host:container`** is what actually lets your browser reach the app.
- Any ID can be shortened to its first few characters, as long as they're unique.
:::
