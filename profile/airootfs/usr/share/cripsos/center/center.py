#!/usr/bin/env python3
"""CripsOS Center – PySide6 + QtWebEngine ablak a HTML felülethez.

A felület (index.html / app.js / style.css) QWebChannel-en keresztül hívja a
Bridge osztály metódusait. A rendszergazdai műveleteket a pkexec-en keresztül
futtatott /usr/local/bin/cripsos-helper végzi (csak az engedélyezett feladatokat).
"""
import json
import os
import re
import shutil
import socket
import subprocess
import sys
from pathlib import Path

from PySide6.QtCore import QObject, QProcess, QUrl, Signal, Slot, Qt
from PySide6.QtGui import QGuiApplication, QIcon
from PySide6.QtWebChannel import QWebChannel
from PySide6.QtWebEngineCore import QWebEnginePage, QWebEngineSettings
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWidgets import QApplication, QMainWindow

HERE = Path(__file__).resolve().parent
HELPER = "/usr/local/bin/cripsos-helper"
GPU_TOOL = "/usr/local/bin/cripsos-gpu-setup"
HOME = Path.home()
MANGOHUD_ENV = HOME / ".config/environment.d/cripsos-mangohud.conf"


def sh(cmd, timeout=10):
    """Parancs futtatása, kimenet szövegként (hiba esetén üres)."""
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout).stdout.strip()
    except Exception:
        return ""


def gib(n_bytes):
    return round(n_bytes / 1024 ** 3, 1)


def human_uptime():
    try:
        secs = int(float(Path("/proc/uptime").read_text().split()[0]))
    except Exception:
        return "–"
    d, r = divmod(secs, 86400)
    h, r = divmod(r, 3600)
    m = r // 60
    parts = []
    if d:
        parts.append(f"{d} nap")
    if h:
        parts.append(f"{h} óra")
    parts.append(f"{m} perc")
    return " ".join(parts[:2])


def fullname():
    try:
        import pwd
        gecos = pwd.getpwuid(os.getuid()).pw_gecos.split(",")[0].strip()
        return gecos or os.environ.get("USER", "")
    except Exception:
        return os.environ.get("USER", "")


class Bridge(QObject):
    taskOutput = Signal(str)
    taskDone = Signal(int)
    updatesReady = Signal(int)
    installProgress = Signal(int, str)

    def __init__(self, window):
        super().__init__()
        self.window = window
        self.proc = None
        self.upd = None

    # ---------- adatok ----------
    @Slot(result=str)
    def catalog(self):
        return (HERE / "catalog.json").read_text(encoding="utf-8")

    @Slot(result=str)
    def sysinfo(self):
        osr = {}
        try:
            for line in Path("/etc/os-release").read_text().splitlines():
                if "=" in line:
                    k, v = line.split("=", 1)
                    osr[k] = v.strip('"')
        except Exception:
            pass
        cpu = "–"
        threads = os.cpu_count() or 0
        try:
            for line in Path("/proc/cpuinfo").read_text().splitlines():
                if line.startswith("model name"):
                    cpu = re.sub(r"\s+", " ", line.split(":", 1)[1]).strip()
                    break
        except Exception:
            pass
        mem_total = mem_avail = 0
        try:
            for line in Path("/proc/meminfo").read_text().splitlines():
                if line.startswith("MemTotal:"):
                    mem_total = int(line.split()[1]) * 1024
                elif line.startswith("MemAvailable:"):
                    mem_avail = int(line.split()[1]) * 1024
        except Exception:
            pass
        du = shutil.disk_usage("/")
        gpus = []
        for line in sh(["lspci", "-mm"]).splitlines():
            if re.search(r'"(VGA compatible controller|3D controller|Display controller)"', line):
                fields = re.findall(r'"([^"]*)"', line)
                if len(fields) >= 3:
                    vendor = fields[1].replace(" Corporation", "").replace("Advanced Micro Devices, Inc. [AMD/ATI]", "AMD")
                    gpus.append(f"{vendor} {fields[2]}")
        session = os.environ.get("XDG_SESSION_TYPE", "")
        plasma = sh(["plasmashell", "--version"]).replace("plasmashell", "KDE Plasma").strip()
        n_pac = len(sh(["pacman", "-Qq"]).splitlines())
        n_flat = len(sh(["flatpak", "list", "--app", "--columns=application"]).splitlines())
        return json.dumps({
            "host": socket.gethostname(),
            "user": os.environ.get("USER", ""),
            "fullname": fullname(),
            "os": f'{osr.get("PRETTY_NAME", "CripsOS")} (rolling)',
            "kernel": os.uname().release,
            "cpu": f"{cpu} ({threads} szál)" if threads else cpu,
            "gpus": gpus or ["–"],
            "desktop": f"{plasma or 'KDE Plasma'} · {session.capitalize() if session else '–'}",
            "ram": {"used": gib(mem_total - mem_avail), "total": gib(mem_total)},
            "disk": {"used": round((du.total - du.free) / 1e9), "total": round(du.total / 1e9)},
            "uptime": human_uptime(),
            "packages": f"{n_pac} (pacman) · {n_flat} (flatpak)",
        })

    @Slot(result=str)
    def installed(self):
        names = set(sh(["pacman", "-Qq"]).splitlines())
        names |= set(sh(["flatpak", "list", "--app", "--columns=application"]).splitlines())
        return json.dumps(sorted(names))

    @Slot(result=str)
    def settings(self):
        current = sh(["powerprofilesctl", "get"])
        profiles = re.findall(r"^\*?\s*([a-z-]+):\s*$", sh(["powerprofilesctl", "list"]), re.M)
        order = ["power-saver", "balanced", "performance"]
        profiles = sorted(set(profiles), key=lambda p: order.index(p) if p in order else 9)
        return json.dumps({
            "mangohud": MANGOHUD_ENV.exists(),
            "profile": current,
            "profiles": profiles,
        })

    @Slot(result=str)
    def gpu(self):
        out = sh([GPU_TOOL, "--detect-json"], timeout=15)
        try:
            return json.dumps(json.loads(out))
        except Exception:
            return json.dumps({"gpus": []})

    @Slot(result=str)
    def updates(self):
        """Elindítja a frissítések keresését a háttérben; az eredmény az updatesReady jelben jön."""
        if self.upd is None and shutil.which("checkupdates"):
            self.upd = QProcess(self)
            self.upd.finished.connect(self._updates_done)
            self.upd.start("checkupdates", [])
        return json.dumps(None)

    def _updates_done(self, code, _status):
        out = bytes(self.upd.readAllStandardOutput()).decode(errors="replace")
        self.upd = None
        # checkupdates: 0 = van frissítés, 2 = nincs, egyéb = hiba
        if code == 0:
            self.updatesReady.emit(len([l for l in out.splitlines() if l.strip()]))
        elif code == 2:
            self.updatesReady.emit(0)
        else:
            self.updatesReady.emit(-1)

    # ---------- beállítások ----------
    @Slot(str, result=str)
    def setPowerProfile(self, profile):
        ok = subprocess.run(["powerprofilesctl", "set", profile]).returncode == 0
        return json.dumps({"ok": ok})

    @Slot(bool, result=str)
    def setMangohud(self, on):
        try:
            if on:
                MANGOHUD_ENV.parent.mkdir(parents=True, exist_ok=True)
                MANGOHUD_ENV.write_text("# CripsOS Center: MangoHud minden Vulkan/OpenGL játékban\nMANGOHUD=1\n")
            elif MANGOHUD_ENV.exists():
                MANGOHUD_ENV.unlink()
            return json.dumps({"ok": True})
        except Exception:
            return json.dumps({"ok": False})

    @Slot(str, result=str)
    def setTaskbar(self, style):
        """Tálca stílus: 'win10' (Start balra) vagy 'win11' (ikonok középen)."""
        script = HERE / f"taskbar-{style}.js"
        if not script.exists():
            return json.dumps({"ok": False})
        qdbus = shutil.which("qdbus6") or shutil.which("qdbus")
        if not qdbus:
            return json.dumps({"ok": False})
        ok = subprocess.run([qdbus, "org.kde.plasmashell", "/PlasmaShell",
                             "org.kde.PlasmaShell.evaluateScript", script.read_text()]).returncode == 0
        if ok:
            cfg = HOME / ".config/cripsos"
            cfg.mkdir(parents=True, exist_ok=True)
            (cfg / "taskbar").write_text(style)
        return json.dumps({"ok": ok})

    @Slot(result=str)
    def taskbar(self):
        f = HOME / ".config/cripsos/taskbar"
        return json.dumps(f.read_text().strip() if f.exists() else "win10")

    @Slot(bool, result=str)
    def setIsland(self, on):
        ok = subprocess.run(["/usr/local/bin/cripsos-island", "on" if on else "off"]).returncode == 0
        return json.dumps({"ok": ok})

    @Slot(result=str)
    def island(self):
        f = HOME / ".config/cripsos/island"
        return json.dumps(f.exists() and f.read_text().strip() == "on")

    # ---------- műveletek ----------
    @Slot(str, result=str)
    def launch(self, desktop_id):
        if not re.fullmatch(r"[A-Za-z0-9._-]+\.desktop", desktop_id):
            return json.dumps({"ok": False})
        for tool in (["gtk-launch", desktop_id.removesuffix(".desktop")], ["kioclient", "exec", desktop_id],
                     ["kstart", "--application", desktop_id]):
            if shutil.which(tool[0]):
                ok = QProcess.startDetached(tool[0], tool[1:])[0]
                if ok:
                    return json.dumps({"ok": True})
        return json.dumps({"ok": False})

    @Slot(str, result=str)
    def mode(self, name):
        """CripsOS mód indítása: 'konzol' vagy 'fejleszto' (cripsos-mode)."""
        if name not in ("konzol", "fejleszto"):
            return json.dumps({"ok": False})
        ok = QProcess.startDetached("/usr/local/bin/cripsos-mode", [name])[0]
        return json.dumps({"ok": ok})

    @Slot(result=str)
    def devTools(self):
        claude = shutil.which("claude") or (HOME / ".local/bin/claude").exists()
        return json.dumps({"claude": bool(claude)})

    @Slot(str, result=str)
    def copy(self, text):
        QGuiApplication.clipboard().setText(text)
        return json.dumps({"ok": True})

    @Slot(result=str)
    def quit(self):
        self.window.close()
        return json.dumps({"ok": True})

    @Slot(str, str)
    def runTask(self, task, args_json):
        if self.proc is not None:
            self.taskOutput.emit("Már fut egy feladat.\n")
            return
        try:
            args = [str(a) for a in json.loads(args_json or "[]")]
        except Exception:
            args = []
        self.proc = QProcess(self)
        self.proc.setProcessChannelMode(QProcess.MergedChannels)
        self.proc.readyReadStandardOutput.connect(self._read)
        self.proc.finished.connect(self._done)
        self.proc.errorOccurred.connect(self._error)
        self.taskOutput.emit(f"$ cripsos-helper {task} {' '.join(args)}\n")
        self.proc.start("pkexec", [HELPER, task, *args])

    def _read(self):
        data = bytes(self.proc.readAllStandardOutput()).decode(errors="replace")
        # pacman/flatpak állapotsorok (\r) egyszerűsítése
        data = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", data).replace("\r\n", "\n")
        data = "\n".join(seg.split("\r")[-1] for seg in data.split("\n"))
        self.taskOutput.emit(data)

    def _done(self, code, _status):
        self.proc = None
        self.taskDone.emit(int(code))

    def _error(self, _err):
        if self.proc is not None and self.proc.state() == QProcess.NotRunning:
            self.taskOutput.emit("A pkexec nem indítható.\n")
            self.proc = None
            self.taskDone.emit(127)


class InstallerBridge(Bridge):
    """A grafikus telepítő háttere (cripsos-center --installer)."""

    @Slot(result=str)
    def env(self):
        return json.dumps({
            "bootmode": "uefi" if Path("/sys/firmware/efi/efivars").exists() else "bios",
            "live": "archisobasedir" in Path("/proc/cmdline").read_text(),
        })

    @Slot(result=str)
    def checkOnline(self):
        ok = subprocess.run(["curl", "-fsS", "--max-time", "8", "-o", "/dev/null", "https://archlinux.org"]).returncode == 0
        return json.dumps({"online": ok})

    @Slot(result=str)
    def disks(self):
        try:
            data = json.loads(sh(["lsblk", "-J", "-b", "-d", "-p", "-o", "NAME,SIZE,MODEL,TRAN,TYPE,RO,RM"]))
        except Exception:
            return json.dumps([])
        boot_src = sh(["findmnt", "-no", "SOURCE", "/run/archiso/bootmnt"])
        boot_dev = sh(["lsblk", "-npo", "PKNAME", boot_src]).splitlines()[0] if boot_src else ""
        if "copytoram=y" in Path("/proc/cmdline").read_text():
            # memóriából fut: az indító lemez (akár a belső) is választható,
            # a telepítő rootként leválasztja, mielőtt törölné
            boot_src = boot_dev = ""
        out = []
        for d in data.get("blockdevices", []):
            name = d.get("name", "")
            if d.get("type") != "disk" or str(d.get("ro")) in ("1", "True", "true"):
                continue
            if name in (boot_dev, boot_src) or name.startswith(("/dev/zram", "/dev/loop", "/dev/sr")):
                continue
            size = int(d.get("size") or 0)
            if size < 20 * 10**9:  # 20 GB alatt nem fér el
                continue
            parts = len([l for l in sh(["lsblk", "-lnpo", "TYPE", name]).splitlines() if l.strip() == "part"])
            out.append({
                "name": name,
                "size": f"{size / 10**9:,.0f} GB".replace(",", " "),
                "model": (d.get("model") or "").strip(),
                "tran": d.get("tran") or "",
                "parts": parts,
            })
        return json.dumps(out)

    @Slot(str)
    def startInstall(self, cfg_json):
        if self.proc is not None:
            return
        cfg_path = Path("/tmp/cripsos-install.json")
        fd = os.open(cfg_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as f:
            f.write(cfg_json)
        self.proc = QProcess(self)
        self.proc.setProcessChannelMode(QProcess.MergedChannels)
        self.proc.readyReadStandardOutput.connect(self._read_install)
        self.proc.finished.connect(self._done)
        self.proc.errorOccurred.connect(self._error)
        self._buf = ""
        cmd = ["/usr/local/bin/cripsos-install", "--auto", str(cfg_path)]
        # A live rendszerben a wheel csoport jelszó nélkül sudo-zhat (10-cripsos-live).
        # A sudo -n soha nem vár jelszóra, így nem akad el egy, a telepítő ablak mögé
        # bújt polkit hitelesítő ablakon. Ha a sudo nem megy, marad a pkexec.
        if shutil.which("sudo") and subprocess.run(["sudo", "-n", "true"], capture_output=True).returncode == 0:
            self.taskOutput.emit("$ sudo cripsos-install --auto\n")
            self.proc.start("sudo", ["-n", *cmd])
        else:
            self.taskOutput.emit("$ pkexec cripsos-install --auto (ha jelszót kér, nézd meg a tálcán)\n")
            self.proc.start("pkexec", cmd)

    def _read_install(self):
        data = self._buf + bytes(self.proc.readAllStandardOutput()).decode(errors="replace")
        data = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", data)
        # a félbevágott utolsó sort a következő olvasásig megtartjuk
        data, _, self._buf = data.replace("\r", "\n").rpartition("\n")
        rest = []
        for line in data.split("\n"):
            m = re.match(r"@@PROGRESS (\d+) (.*)", line)
            if m:
                self.installProgress.emit(int(m.group(1)), m.group(2))
            else:
                rest.append(line)
        self.taskOutput.emit("\n".join(rest))

    @Slot(result=str)
    def reboot(self):
        subprocess.Popen(["systemctl", "reboot"])
        return json.dumps({"ok": True})


class Page(QWebEnginePage):
    def javaScriptConsoleMessage(self, level, message, line, source):
        if os.environ.get("CRIPSOS_DEBUG"):
            print(f"[js] {source}:{line}: {message}", file=sys.stderr)

    def acceptNavigationRequest(self, url, nav_type, is_main_frame):
        # külső linkek a böngészőben nyíljanak meg
        if url.scheme() in ("http", "https"):
            QProcess.startDetached("xdg-open", [url.toString()])
            return False
        return super().acceptNavigationRequest(url, nav_type, is_main_frame)


def main():
    os.environ.setdefault("QTWEBENGINE_CHROMIUM_FLAGS", "--disable-gpu-compositing")
    QApplication.setAttribute(Qt.AA_ShareOpenGLContexts)
    app = QApplication(sys.argv)
    app.setApplicationName("CripsOS Center")
    app.setDesktopFileName("cripsos-center")
    app.setWindowIcon(QIcon.fromTheme("cripsos", QIcon("/usr/share/cripsos/logo.svg")))

    installer = "--installer" in sys.argv[1:]
    win = QMainWindow()
    win.setWindowTitle("CripsOS telepítése" if installer else "CripsOS Center")
    win.resize(1280, 800) if installer else win.resize(1360, 860)
    win.setMinimumSize(980, 640)

    view = QWebEngineView(win)
    page = Page(view)
    page.setBackgroundColor(Qt.black)
    view.setPage(page)
    s = page.settings()
    s.setAttribute(QWebEngineSettings.LocalContentCanAccessFileUrls, True)
    s.setAttribute(QWebEngineSettings.LocalContentCanAccessRemoteUrls, False)
    view.setContextMenuPolicy(Qt.NoContextMenu)

    bridge = (InstallerBridge if installer else Bridge)(win)
    channel = QWebChannel(page)
    channel.registerObject("bridge", bridge)
    page.setWebChannel(channel)

    url = QUrl.fromLocalFile(str(HERE / ("installer.html" if installer else "index.html")))
    start = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--page=")), None)
    if start:
        url.setQuery(f"page={start}")
    view.setUrl(url)
    win.setCentralWidget(view)
    if installer:
        win.showMaximized()
    else:
        win.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
