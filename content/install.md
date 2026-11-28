::: learn
- What your PC needs before installing Docker Desktop on Windows
- How to install or update WSL 2
- How to install Docker Desktop and check that it works
- The first errors people usually hit, and how to fix them
:::

This station is for **Windows** (what I use). Mac and Linux are covered briefly at the end. Steps and menus can change between versions, so if a screen looks different, Docker's official install page is the source of truth: [docs.docker.com/desktop/setup/install/windows-install](https://docs.docker.com/desktop/setup/install/windows-install/).

## 1. Check your PC is ready

Docker Desktop runs its Linux VM through **WSL 2**, which needs **hardware virtualization** turned on.

**Check it:** open **Task Manager → Performance → CPU** and look for **Virtualization: Enabled**.

If it says **Disabled**, you turn it on in your PC's BIOS/UEFI settings (often called *Intel VT-x*, *Intel Virtualization Technology* or *AMD SVM*). The way into the BIOS depends on the PC maker; search for your laptop model plus "enable virtualization".

You also need a reasonably recent, 64-bit **Windows 10 or Windows 11**, kept up to date with Windows Update.

## 2. Install or update WSL 2

Open **PowerShell as Administrator** (right-click Start → *Terminal (Admin)*) and run:

```powershell
wsl --install
```

This turns on WSL and installs a default Linux distribution (Ubuntu). **Restart your PC** when it asks. If WSL is already installed, update it instead and check the version:

```powershell
wsl --update
wsl --version
```

::: tip Keep WSL up to date
Docker's docs ask for a recent WSL version (2.1.5 or later at the time of writing). `wsl --update` takes care of that.
:::

## 3. Install Docker Desktop

1. Download **Docker Desktop for Windows** from [docker.com](https://www.docker.com/products/docker-desktop/).
2. Run **Docker Desktop Installer.exe**. The recommended options are fine: **WSL 2** is the default backend.
3. When it finishes, **start Docker Desktop** from the Start menu, accept the terms, and wait until the bottom-left shows that the **engine is running**. Signing in is optional.

::: key Docker Desktop must be running
The `docker` command is only a client: it talks to the engine inside Docker Desktop. If Docker Desktop is closed, commands fail. You can set it to start when you sign in to Windows in **Settings → General**.
:::

::: warn License note
Docker Desktop is free for personal use, learning, open-source and small businesses. Larger companies (more than 250 employees **or** more than $10 million a year in revenue) need a paid subscription to use it at work.
:::

## 4. Check that it works

Open a normal terminal (PowerShell, Command Prompt or VS Code's terminal) and run:

```bash
docker --version
```

You should see something like `Docker version 2x.x.x`. Now run your first container:

```bash
docker run hello-world
```

Docker can't find the `hello-world` image locally, **pulls it** from Docker Hub, starts a container, and prints **"Hello from Docker!"** with a short explanation of what just happened. The container then exits: its only job was to print that message.

```bash
docker ps -a
```

shows that stopped `hello-world` container. You're ready.

::: tip Nice extra: the VS Code extension
Install the **Docker** (or **Container Tools**) extension in VS Code. It highlights Dockerfiles, suggests instructions as you type, and shows your images and containers in a side panel.
:::

## 5. Errors I might hit

::: broke "error during connect" / cannot connect to the Docker engine
**What happened:** any `docker` command prints an error about not being able to connect to the Docker daemon or engine.

**Why:** Docker Desktop isn't running (or is still starting).

**Fix:** open Docker Desktop and wait until the engine shows as running, then try again.
:::

::: broke Docker Desktop says virtualization or WSL isn't available
**What happened:** Docker Desktop won't start and complains about virtualization, WSL 2 or the Linux VM.

**Why:** virtualization is off in the BIOS, or WSL is missing or outdated.

**Fix:** check **Task Manager → Performance → CPU → Virtualization**, turn it on in the BIOS if needed, then run `wsl --update` in an admin PowerShell and restart.
:::

::: broke Port 80 is already in use
**What happened:** `docker run -p 80:80 …` fails because the port is already allocated.

**Why:** something else on Windows (another container, or a program like IIS) is already using port 80.

**Fix:** stop the other container (`docker ps`, then `docker stop <name>`), or simply use another port on your side: `-p 3000:80`, then open `http://localhost:3000`.
:::

## On Mac or Linux

- **Mac:** download Docker Desktop for Mac and pick the right chip: **Apple silicon** (M1/M2/M3/M4) or **Intel**. Drag it to Applications, start it, then run `docker run hello-world`.
- **Linux:** you can install **Docker Engine** directly (no VM needed, because Linux already has the right kernel), following the steps for your distribution on docs.docker.com. Docker Desktop for Linux exists too.

::: quiz
? Where do you check whether hardware virtualization is on in Windows?
- Control Panel → Programs
+ Task Manager → Performance → CPU
- File Explorer → This PC
> It shows "Virtualization: Enabled" or "Disabled".
? Which command installs WSL on a Windows PC that doesn't have it?
+ `wsl --install`
- `docker install wsl`
- `npm install wsl`
> Run it in PowerShell as Administrator, then restart.
? Every `docker` command fails with an error about connecting to the engine. What's the most likely cause?
- The image is broken
+ Docker Desktop isn't running yet
- Your internet is off
> The CLI talks to the engine inside Docker Desktop, so start the app first.
? What does `docker run hello-world` do the first time?
- Opens a website
- Installs Docker
+ Pulls the hello-world image, runs a container that prints a message, and the container exits
> A quick end-to-end test: pull, create, run, exit.
:::

::: remember
- Windows needs **virtualization enabled** and **WSL 2** (`wsl --install` or `wsl --update`).
- Install Docker Desktop with the default **WSL 2** backend, then **start it** before using `docker`.
- Test with `docker --version` and `docker run hello-world`.
- Most first errors: Docker Desktop not running, virtualization off, or a port already in use.
:::
