::: learn
- How these notes are organised, and how they grow as I learn
- What Docker is, in one minute, and the problem it solves
- The four words you'll hear all the time: image, container, Dockerfile, registry
:::

Welcome! These are my Docker notes, written while I learn. They're for **beginners**: if a word sounds scary, it gets explained the first time it shows up. You don't need to know Linux or servers. If you can open a terminal and type a command, you're ready.

## How every station works

Each chapter is a station on the map. At every station you'll find the same things:

- **"Think of it like…" boxes** that explain an idea with something from everyday life.
- **Commands and files, one step at a time.** Every code block has a **Copy** button.
- **Live demos** you can click right inside the page, so you can *see* what Docker is doing.
- **"Things that broke" boxes**: real errors I hit while learning, and how I fixed them.
- **A short quiz** at the end. Click an answer to check yourself.
- **A "Remember" list**: the few things to keep from the station.

When you finish a station, press **Mark this station as done** at the bottom. Your progress shows on the map on the home page (it's saved in this browser only).

## Docker in one minute

You build an app on your laptop. It works. You send it to a friend, or put it on a server, and it breaks: a different Node version, a missing library, a setting that only exists on your machine. Every developer has said it: **"but it works on my machine!"**

Docker's answer is simple: **ship the machine setup together with the app.** You pack your code *and* everything it needs to run (the right Node version, the libraries, the settings) into one standard box. That box runs the same way on your laptop, your friend's laptop and a server.

::: analogy Think of it like a Mumbai dabbawala's tiffin
The dabbawalas deliver lakhs of lunches every day without mixing them up. They don't care what's inside: dal, rice, rotis. Every tiffin is the **same standard box**, so it can be carried, stacked and delivered the same way. A Docker container is that tiffin for software: whatever's inside (a Node app, a Python app, a database), Docker can start, stop and move it the same way.
:::

The quickest way to see it: with Docker installed, this one command downloads a tiny test app and runs it.

```bash
docker run hello-world
```

## The four words you'll hear all the time

| Word | What it is | Everyday version |
|---|---|---|
| **Image** | A read-only package: your app plus everything it needs | The recipe and packed ingredients |
| **Container** | A running copy of an image | The dish actually being cooked |
| **Dockerfile** | A text file with the steps to build an image | The written recipe card |
| **Registry** | An online store of images, like Docker Hub | A shop where you get recipe packs |

The most important pair is **image vs container**. One image can start many containers, and a container can be stopped, started and thrown away without ever changing the image. Try it:

[[demo:imagecontainer]]

::: key The big idea
An **image** never changes. A **container** is a running copy with its own scratch space on top. Delete the container and anything written inside it is gone. That's why later stations talk about **volumes**: the way to keep data safe outside a container.
:::

## How these notes grow

The map on the home page shows the whole route, but most stations are **dashed** at first. Each one lights up when I reach that part of my tutorial and write it up. So this guide is a record of real learning, mistakes included.

Here's what a "Things that broke" box looks like:

::: broke Docker commands fail on Windows right after a restart
**What happened:** `docker ps` printed an error about not being able to connect to the Docker engine.

**Why:** the `docker` command is only a client. It talks to the Docker engine, which runs inside **Docker Desktop**, and Docker Desktop wasn't open yet.

**Fix:** start Docker Desktop, wait until it says the engine is running, then run the command again.
:::

## A study plan that works

1. **Watch, then type every command yourself.** Docker is learned in the terminal, not by watching.
2. **Read the matching station here** to make sure the *why* is clear.
3. **Break things on purpose.** Stop a container, delete it, run it again. Containers are cheap to throw away.
4. **Write down every error.** Each one becomes a "Things that broke" box, and they're great stories for interviews.
5. **Dockerise one of your own projects** once you reach Compose. Recruiters love seeing a `Dockerfile` and `docker-compose.yml` in your repos.

::: quiz
? What problem does Docker mainly solve?
- It makes your code run faster
+ An app that works on one machine but breaks on another
- It writes the Dockerfile for you
> Docker packs the app together with everything it needs, so it runs the same way everywhere.
? You run `docker run my-app` three times. What do you have now?
- Three images
+ One image and three containers
- One container, started three times
> Every `docker run` creates a new container from the same image.
? You write a file inside a container, then delete the container with `docker rm`. What happens to the file?
- It's saved into the image
- It moves to the next container you start
+ It's gone, along with the container
> A container's own files live only as long as the container. To keep data, you'll use volumes (a later station).
:::

::: remember
- Docker packs an app **and** its setup into one standard box, so it runs the same everywhere.
- **Image** = read-only recipe. **Container** = a running copy of it.
- One image can start many containers. Changing a container never changes the image.
- Deleting a container deletes the files written inside it.
- The `docker` command is a client; Docker Desktop runs the engine it talks to.
:::
