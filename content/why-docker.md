::: learn
- The everyday problems Docker solves for developers and teams
- What a container really is, compared with a virtual machine (VM)
- Why containers start in seconds and stay small
- Why Docker on Windows and Mac still uses a small Linux VM underneath
:::

Before typing more commands, it helps to know **why** everyone uses Docker. It isn't magic: it fixes a handful of very ordinary, very annoying problems.

## The problems Docker solves

### 1. "But it works on my machine!"

Your app runs fine on your laptop. On your friend's laptop, or on the server, it crashes. The usual reasons:

- a **different version** of Node, Python or a database
- a **missing library** or system tool
- a **different setting** or environment variable

With Docker, the app and **everything it needs** travel together in an image. If it runs in a container on your laptop, it runs the same way anywhere Docker runs.

### 2. Different projects need different versions

An old project needs Node 14, a new one needs Node 22, and a third needs a specific version of PostgreSQL. Installing all of them on one computer gets messy fast. With Docker, **each project brings its own versions** inside its own containers, and nothing is installed on your computer itself.

### 3. Setting up a team takes days

A new teammate joins. Without Docker they follow a long setup document, and something always goes wrong. With Docker, the setup *is* the `Dockerfile` (and later a `docker-compose.yml`): clone the repo, run one command, done.

### 4. Development and production drift apart

If your laptop runs one setup and the server runs another, bugs appear only in production. Shipping **the same image** to every environment keeps them identical.

::: analogy Think of it like a travel kit
Instead of hoping every hotel has the right charger, toothbrush and medicines, you carry a kit with exactly what you need. A Docker image is the app's travel kit: wherever it goes, it brings its own Node version, libraries and settings.
:::

## Containers vs virtual machines

You might think: "a **virtual machine** can do this too." A VM (like VirtualBox or VMware) runs a whole second computer inside yours, with its own operating system. That also gives isolation and the same setup everywhere. So why containers?

| | Virtual machine | Container |
|---|---|---|
| What's inside | A **full operating system** + your app | Just your app + its libraries |
| Kernel (the core of the OS) | Its own | **Shares the host's** kernel |
| Size | Usually several **GB** | Often tens or hundreds of **MB** |
| Start-up time | Like booting a computer: **a minute or so** | Like starting a program: **seconds** |
| How many per machine | A few | Many |
| Sharing setup | Share a big VM image | Share a small `Dockerfile` or image |

The key difference: a VM **pretends to be a whole computer**, so each one boots and runs its own operating system. A container is just a **normal process on your machine** that the kernel keeps walled off, with its own files, network and limits. Nothing extra to boot, so it's light and fast.

::: analogy Think of it like houses vs flats
**VMs are separate houses**: each has its own foundation, plumbing and electricity, which is solid but expensive. **Containers are flats in one building**: each flat is private and locked, but they all share the building's foundation and pipes (the kernel). You can fit many more flats than houses on the same land.
:::

[[demo:vmvscontainer]]

::: tip VMs still have their place
VMs give **stronger isolation** (separate kernels) and can run a completely different OS, like Windows inside Linux. Cloud servers are often VMs, and Docker containers run **inside** them. The two work together; they don't compete.
:::

## Docker on Windows and Mac: a small Linux VM underneath

Containers share the **Linux** kernel, but Windows and macOS aren't Linux. So **Docker Desktop** quietly runs one small, lightweight Linux VM, and all your containers run inside that one VM. On Windows that VM is usually provided by **WSL 2** (Windows Subsystem for Linux).

You don't manage this VM yourself. It's why you need to **start Docker Desktop** before `docker` commands work, and why installing Docker on Windows involves WSL 2 (next station).

## The pieces of Docker

| Piece | What it does |
|---|---|
| **Docker Engine** | The background service that builds images and runs containers |
| **Docker CLI** | The `docker` command you type. It sends requests to the engine |
| **Docker Desktop** | The app for Windows and Mac: engine + CLI + the Linux VM + a dashboard |
| **Docker Hub** | The online library of images, like `node`, `nginx`, `postgres` |

::: quiz
? What is the main difference between a container and a virtual machine?
- Containers can only run Node.js apps
+ A container shares the host's kernel; a VM runs its own full operating system
- VMs are always faster than containers
> Because nothing extra boots, containers start in seconds and stay small.
? Your team has projects that need Node 14 and Node 22. How does Docker help?
- It upgrades the Node 14 project automatically
+ Each project runs in its own containers with its own Node version, without installing either on your computer
- It doesn't: you must pick one version
> Each image carries its own Node version, so projects never fight over what's installed.
? Why does Docker Desktop on Windows use WSL 2?
+ Containers need a Linux kernel, and WSL 2 provides one in a lightweight VM
- Windows can't run any programs without WSL 2
- WSL 2 is Docker's paid version
> All your containers run inside that one small Linux VM that Docker Desktop manages.
:::

::: remember
- Docker fixes "works on my machine", version clashes, slow team setup and dev/production differences.
- A **VM** runs a full OS of its own; a **container** shares the host's kernel and is just an isolated process.
- So containers are **smaller** (MB, not GB) and **start in seconds**.
- On Windows and Mac, Docker Desktop runs one small Linux VM (WSL 2 on Windows) that hosts all containers.
:::
