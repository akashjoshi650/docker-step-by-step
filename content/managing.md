::: learn
- The everyday commands for **images**: tag, list, inspect, remove
- The everyday commands for **containers**: name, configure, list, remove
- `docker start` vs `docker run`: restarting a stopped container
- Attached vs detached containers, where `console.log()` goes, `docker attach` and `docker logs -f`
- The one trick that answers most questions: `--help`
:::

So far you've built and run things. Now you'll learn to **look after** them: name them, find them, look inside them and clean them up. Everything here falls into two groups: commands for **images** and commands for **containers**.

::: key The trick that works everywhere: --help
Add **`--help`** to any Docker command to see every option it has: `docker --help`, `docker run --help`, `docker ps --help`, `docker image --help`. You don't need to memorise every flag. Just remember they're one `--help` away.
:::

## The overview

| | Images | Containers |
|---|---|---|
| **Name them** | Tag: `-t name:tag`, `docker tag` | `--name` |
| **List them** | `docker images` | `docker ps` (running), `docker ps -a` (all) |
| **Look inside** | `docker image inspect` | `docker logs`, see `--help` for more |
| **Remove them** | `docker rmi`, `docker image prune` | `docker rm`, `docker container prune` |

## Images

### Naming images: tags

Until now our image was called `609987c`, which is hard to remember. Give it a name when you build, with **`-t`**:

```bash
docker build -t goals:latest .
```

The name has two parts, **`name:tag`**:

- **name** (also called the *repository*): what the image is, like `goals` or `node`.
- **tag**: which version, like `latest`, `v1` or `20-alpine`. If you leave it out, Docker uses `latest`.

That's why you can write `FROM node:20`: `node` is the name and `20` is the tag. To give an existing image an extra name, use `docker tag`:

```bash
docker tag goals:latest goals:v1
```

Both names now point to the **same image** (same ID). Nothing is copied.

### Listing images

```bash
docker images
```

Shows each image's **REPOSITORY** (name), **TAG**, **IMAGE ID**, when it was created and its **SIZE**. Images built without `-t` show as `<none>`.

### Inspecting an image

```bash
docker image inspect goals:latest
```

Prints a long JSON description of the image. Useful parts:

- **`Id`** and **`Created`**: the full ID and when it was built.
- **`Config`**: the settings baked in by the Dockerfile: `ExposedPorts` (from `EXPOSE`), `Env`, `Cmd` (from `CMD`), `WorkingDir` (from `WORKDIR`).
- **`Os`**: usually `linux`.
- **`RootFS` → `Layers`**: one entry per layer. You'll see more layers than your Dockerfile has lines, because the `node` base image brings its own.

### Removing images

```bash
docker rmi goals:latest
docker image prune
docker image prune -a
```

- **`docker rmi`** removes one or more images, by name or ID.
- **`docker image prune`** removes **dangling** images: the untagged `<none>` ones left behind when you rebuild with the same name.
- **`docker image prune -a`** removes **every image no container is using**.

::: warn An image in use can't be removed
`docker rmi` refuses to remove an image while **any container uses it, even a stopped one**. Remove the container first (`docker rm`), then the image.
:::

## Containers

### Naming containers

Instead of a random name like `condescending_wozniak`, choose one with **`--name`**:

```bash
docker run -p 3000:80 -d --rm --name goalsapp goals:latest
```

Now `docker stop goalsapp` and `docker logs goalsapp` are easy to type. A name can only be used by **one container at a time** (even a stopped one); remove the old container to reuse the name.

### Configuring containers: the main run options

`docker run` has dozens of options (`docker run --help`). The ones you'll use all the time:

| Option | What it does |
|---|---|
| `-p 3000:80` | Publish a port: your port 3000 → the container's port 80 |
| `-d` | **Detached**: run in the background and give your terminal back |
| `-it` | Interactive with a terminal (for things like the Node REPL) |
| `--name goalsapp` | Give the container a name |
| `--rm` | **Remove the container automatically** when it stops |

### Stopping and restarting: docker start vs docker run

`docker run` **always creates a brand-new container** from an image. But if nothing in your code changed, you don't need a new one: the old, stopped container is still there (see `docker ps -a`) and can simply be started again.

```bash
docker stop goalsapp       # stop it (it's kept, not deleted)
docker start goalsapp      # start the SAME container again, detached (prompt comes back)
docker start -a goalsapp   # start it again in ATTACHED mode: see its console.log() output here
```

`-a` (attach) makes `docker start` behave like an attached `docker run`: the output shows in your terminal and the terminal stays blocked.

::: warn docker start takes a container, not an image
`docker start -a goalsapp` uses the **container** name (or ID) from `docker ps -a`, not the image name. `docker start -a goals` would fail with "No such container", because `goals` is an image. Images are only used with `docker run`.
:::

| | `docker run` | `docker start` |
|---|---|---|
| What it does | Creates a **new** container from an **image**, then starts it | Starts an **existing, stopped** container |
| Needs | An image name or ID | A container name or ID |
| Options like `-p`, `--name` | Set here | Not needed: the container keeps the settings it was created with (same port mapping, same name) |
| Terminal | **Attached** by default (blocks your terminal) | **Detached** by default (prompt comes back) |
| Use it when | First run, or after rebuilding the image because the code changed | Nothing changed, you just want the stopped container back |

::: warn Code changed? docker start won't pick it up
A container runs the image it was created from. If you edit `server.js`, rebuild the image (`docker build`) and create a **new** container with `docker run`. `docker start` only restarts the old one, old code included.
:::

### Attached vs detached

Containers run in one of two modes:

- **Attached**: your terminal is connected to the container. Everything the app prints (every `console.log()` in `server.js`) shows up in that terminal, but the terminal is **blocked**: the prompt doesn't come back while the container runs. You need a second terminal for other commands.
- **Detached**: the container runs **in the background**. Docker gives you the prompt back straight away, and the app's output **doesn't** appear in your terminal.

| | Attached | Detached |
|---|---|---|
| `docker run` | **default** | add **`-d`** |
| `docker start` | add **`-a`** | **default** |
| Terminal | Blocked until the container stops | Free right away |
| `console.log()` output | Shown live in that terminal | Not shown, but **kept**: read it with `docker logs` |

Our goals app does `console.log(enteredGoal)` whenever you submit the form. Run it **attached** and each new goal appears in your terminal. Run it with **`-d`** and you see nothing, even though the log still happens inside the container.

```bash
docker run -p 3000:80 --name goalsapp goals       # attached: goals appear here, terminal blocked
docker run -d -p 3000:80 --name goalsapp goals    # detached: prompt comes back, no output shown
```

(Remove the first container before running the second one, because the name `goalsapp` can only be used once.)

### Seeing the output again: docker attach and docker logs

Started detached but want to see what the app prints? Two options:

```bash
docker attach goalsapp      # attach your terminal again: new output from now on, terminal blocked
docker logs goalsapp        # print everything the container has logged so far, then return
docker logs -f goalsapp     # print past logs AND keep following new ones (Ctrl+C stops following)
```

- **`docker attach`** reconnects your terminal to a running container. You see **new** output from that moment on.
- **`docker logs`** shows **everything the container has printed since it started**, even while you weren't attached. It's a snapshot and your prompt comes back.
- **`docker logs -f`** (`-f` = follow) shows the past logs and then keeps streaming new ones, like being attached. Press **Ctrl+C** to stop following; the container keeps running.

::: tip Which one should I use?
For a web server you rarely need to type into, run it **detached** (`-d`) and check **`docker logs -f`** when you want to watch it. For a container you interact with (like `node` with `-it`), stay attached.
:::

Try it with two terminals:

[[demo:attach]]

::: broke Ctrl+C doesn't stop my attached Node container
**What happened:** the container was running attached, and pressing Ctrl+C didn't stop it.

**Why:** the Node server is the container's main process, and it often doesn't react to Ctrl+C there.

**Fix:** open a second terminal and run `docker stop goalsapp`. Or run it detached with `-d` from the start.
:::

### Listing containers

```bash
docker ps        # running containers
docker ps -a     # all containers, including stopped ones
```

### Removing containers

```bash
docker rm goalsapp
docker rm eager_raman brave_kalam
docker container prune
```

- **`docker rm`** removes one or more **stopped** containers. A running one has to be stopped first (or forced with `docker rm -f`).
- **`docker container prune`** removes **all stopped containers** at once.
- Easiest of all: start containers with **`--rm`** and they clean themselves up when stopped. Perfect for our goals app, because every code change means a new image and a new container anyway.

::: tip Copying files in and out: docker cp
`docker cp` copies files between your computer and a container (running or stopped): `docker cp notes.txt goalsapp:/node-app/` copies in, `docker cp goalsapp:/node-app/notes.txt .` copies out. Handy for grabbing a log file, but don't use it to update code: rebuild the image instead.
:::

## Try it

Here's a playground that behaves like Docker for the commands in this station. Click the buttons in order, or type your own commands. Try breaking things too: remove an image a container is using, or reuse a container name.

[[demo:cli]]

::: quiz
? Your code hasn't changed and the stopped container `goalsapp` still exists. What's the quickest way to run the app again?
- `docker run -p 3000:80 goals` again
+ `docker start goalsapp`
- `docker build .` and then `docker run`
> `docker start` restarts the existing container with the same settings. No new container, no rebuild.
? You run the goals app with `docker run -d …` and submit a goal. Where does the `console.log()` output go?
- Nowhere: detached containers don't log
- It appears in your terminal anyway
+ It's kept by Docker: see it with `docker logs` (or `docker attach` for new output)
> Detached only means your terminal isn't connected. The output is still recorded.
? How do you give an image the name `goals` with the tag `latest` while building it?
- `docker build --name goals:latest .`
+ `docker build -t goals:latest .`
- `docker tag build goals .`
> `-t name:tag` names the image. `--name` is for containers.
? You start a container with `--rm`. What happens when you stop it?
- It's paused and can be resumed
+ It's removed automatically
- Its image is removed too
> `--rm` saves you from running `docker rm` by hand.
? `docker rmi goals` fails with a conflict error. What is the most likely reason?
- The image is too big
+ A container, maybe a stopped one, is still using the image
- Images can only be removed with prune
> Remove the container first (`docker rm`), then the image.
? Your container runs in the background with `-d`. How do you see what it printed?
- `docker ps -a`
- `docker image inspect`
+ `docker logs <name>` (add `-f` to keep following)
> Detached containers keep running; their output is kept for `docker logs`.
? What does `docker image prune` remove by default?
+ Dangling images: untagged `<none>` images
- Every image on your computer
- All stopped containers
> Add `-a` to remove every image that no container is using.
:::

::: remember
- Stuck? Add **`--help`** to any command.
- **Images:** name with `-t name:tag` (or `docker tag`), list with `docker images`, inspect with `docker image inspect`, remove with `docker rmi` / `docker image prune`.
- **Containers:** name with `--name`, list with `docker ps -a`, remove with `docker rm` / `docker container prune`, or let `--rm` do it.
- `docker run` makes a **new** container; `docker start` restarts a **stopped** one (no code change needed).
- `docker run` is **attached** by default (`-d` to detach); `docker start` is **detached** by default (`-a` to attach).
- Attached: `console.log()` shows live and the terminal is blocked. Detached: see it with `docker logs` (`-f` to follow) or `docker attach`.
- An image can't be removed while any container (even a stopped one) uses it.
:::
