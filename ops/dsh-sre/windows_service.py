"""Own native Windows processes and logs for the shared DSH service commands."""
import ctypes
from ctypes import wintypes
from ipaddress import IPv4Address, IPv4Network
import json
import os
from pathlib import Path
import re
import socket
import ssl
import subprocess
import tempfile
import time


ROOT = Path.home() / '.dsh'
CONFIG = ROOT / 'services/windows-config.json'


def configuration():
    return json.loads(CONFIG.read_text(encoding='utf-8-sig'))


def blog_available():
    if not CONFIG.is_file():
        return False
    repository = Path(configuration()['repository'])
    return all((repository / path).is_file() for path in (
        'sites/personal-blog/dist/index.html',
        'sites/personal-blog/node_modules/vite/bin/vite.js',
    ))


def inspect_process(pid):
    if type(pid) is not int or pid <= 0:
        return None
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    kernel.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
    kernel.OpenProcess.restype = wintypes.HANDLE
    kernel.CloseHandle.argtypes = [wintypes.HANDLE]
    kernel.QueryFullProcessImageNameW.argtypes = [wintypes.HANDLE, wintypes.DWORD, wintypes.LPWSTR, ctypes.POINTER(wintypes.DWORD)]
    kernel.GetProcessTimes.argtypes = [wintypes.HANDLE, *([ctypes.POINTER(wintypes.FILETIME)] * 4)]
    kernel.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
    handle = kernel.OpenProcess(0x1000 | 0x100000, False, pid)
    if not handle:
        error = ctypes.get_last_error()
        if error in (5, 87):  # An inaccessible or absent PID cannot be our managed process.
            return None
        raise ctypes.WinError(error)
    try:
        if kernel.WaitForSingleObject(handle, 0) == 0:
            return None
        size = wintypes.DWORD(32768)
        image = ctypes.create_unicode_buffer(size.value)
        times = [wintypes.FILETIME() for _ in range(4)]
        if not kernel.QueryFullProcessImageNameW(handle, 0, image, ctypes.byref(size)) or not kernel.GetProcessTimes(handle, *map(ctypes.byref, times)):
            raise ctypes.WinError(ctypes.get_last_error())
        query = ctypes.WinDLL('ntdll').NtQueryInformationProcess
        query.argtypes = [wintypes.HANDLE, wintypes.ULONG, ctypes.c_void_p, wintypes.ULONG, ctypes.POINTER(wintypes.ULONG)]
        query.restype = wintypes.LONG
        length = wintypes.ULONG()
        # ProcessCommandLineInformation is available on the Windows versions supported by Node 24.
        query(handle, 60, None, 0, ctypes.byref(length))
        if not length.value:
            raise OSError(f'Cannot read command line for process {pid}.')
        buffer = ctypes.create_string_buffer(length.value)
        if query(handle, 60, buffer, length, ctypes.byref(length)) < 0:
            raise OSError(f'Cannot read command line for process {pid}.')
        class UnicodeString(ctypes.Structure):
            _fields_ = [('length', wintypes.USHORT), ('maximum', wintypes.USHORT), ('buffer', ctypes.c_void_p)]
        text = UnicodeString.from_buffer(buffer)
        command_line = ctypes.wstring_at(text.buffer, text.length // 2)
        return {'pid': pid, 'executable': image.value, 'commandLine': command_line,
                'created': (times[0].dwHighDateTime << 32) | times[0].dwLowDateTime}
    finally:
        kernel.CloseHandle(handle)


def command_arguments(command_line):
    shell = ctypes.WinDLL('shell32', use_last_error=True)
    shell.CommandLineToArgvW.argtypes = [wintypes.LPCWSTR, ctypes.POINTER(ctypes.c_int)]
    shell.CommandLineToArgvW.restype = ctypes.POINTER(wintypes.LPWSTR)
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    kernel.LocalFree.argtypes = [ctypes.c_void_p]
    kernel.LocalFree.restype = ctypes.c_void_p
    count = ctypes.c_int()
    arguments = shell.CommandLineToArgvW(command_line, ctypes.byref(count))
    if not arguments:
        raise ctypes.WinError(ctypes.get_last_error())
    try:
        return [arguments[i] for i in range(count.value)]
    finally:
        kernel.LocalFree(arguments)


def private_address(address):
    if not isinstance(address, str):
        raise ValueError('Expected a private LAN IPv4 address')
    ip = IPv4Address(address)
    if not any(ip in IPv4Network(net) for net in ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16')):
        raise ValueError('Expected a private LAN IPv4 address')
    return str(ip)


def service_host(profile):
    hosts = ROOT / 'services/windows-lan.json'
    if profile not in ('web', 'student') or not hosts.is_file():
        return '127.0.0.1'
    entries = json.loads(hosts.read_text(encoding='utf-8-sig'))
    if not isinstance(entries, dict):
        raise ValueError('windows-lan.json must map profile names to private IPv4 addresses.')
    return private_address(entries[profile]) if profile in entries else '127.0.0.1'


def launch_arguments(profile, port, config, *, host=None, tls=True):
    repository = Path(config['repository'])
    if profile == 'blog':
        entry = repository / 'sites/personal-blog/node_modules/vite/bin/vite.js'
        args = [str(entry), 'dist', '--host', '127.0.0.1', '--port', str(port), '--strictPort']
        directory = repository / 'sites/personal-blog'
    else:
        entry = Path(config['dshCli'])
        host = service_host(profile) if host is None else host
        args = [str(entry), '--profile', profile, '--host', host, '--port', str(port), '--no-open']
        if host != '127.0.0.1' and tls:
            certs = ROOT / 'services/tls' / host
            args.extend(['--tls-cert', str(certs / 'cert.pem'), '--tls-key', str(certs / 'key.pem')])
        directory = repository
    return [config['node'], *args], directory


def managed_process(profile, port):
    record_path = ROOT / 'services' / f'windows-{profile}.json'
    if not record_path.is_file():
        return None
    record = json.loads(record_path.read_text(encoding='utf-8-sig'))
    if record.get('profile') != profile or record.get('port') != port:
        raise ValueError(f'Invalid process record: {record_path}')
    process = inspect_process(record.get('pid'))
    if not process:
        return None
    config = configuration()
    executable = process.get('executable')
    command_line = process.get('commandLine')
    if not executable or not command_line:
        return None
    if Path(executable).resolve() != Path(config['node']).resolve():
        return None
    # An edited LAN file describes the next launch, not the owner of a live PID.
    actual = command_arguments(command_line)
    host = '127.0.0.1'
    if record.get('created') and record.get('commandLine'):
        if record['commandLine'] != command_line:
            return None
        if profile in ('web', 'student') and '--host' in actual:
            try:
                host = actual[actual.index('--host') + 1]
                if host != '127.0.0.1':
                    private_address(host)
            except (IndexError, ValueError):
                return None
    tls = '--tls-cert' in actual
    args, _ = launch_arguments(profile, port, config, host=host, tls=tls)
    if len(actual) != len(args) or Path(actual[1]).resolve() != Path(args[1]).resolve() or actual[2:] != args[2:]:
        return None
    # A PID may be reused even by the same command after the managed process exits.
    if record.get('created') and record['created'] != process['created']:
        return None
    return dict(process, host=host, scheme='https' if tls else 'http')


def status(profile, port):
    process = managed_process(profile, port)
    log = ROOT / 'logs' / f'windows-{profile}.log'
    url = None
    base = None
    errors = []
    if process:
        host = process['host']
        scheme = process['scheme']
        base = f'{scheme}://{host}:{port}/'
        if host != '127.0.0.1':
            try:
                check_local_address(host)
            except OSError as error:
                errors.append(str(error))
        if profile == 'blog':
            url = base
        elif not errors and log.is_file():
            with log.open('rb') as stream:
                stream.seek(0, 2)
                stream.seek(max(0, stream.tell() - 1024 * 1024))
                content = stream.read().decode('utf-8', errors='replace')
            urls = re.findall(re.escape(base) + r'\?token=[A-Za-z0-9_-]+', content)
            url = urls[-1] if urls else None
    return {
        'pids': [process['pid']] if process else [],
        'state': 'unhealthy' if process else 'stopped',
        'httpReady': False,
        'baseUrl': base,
        'url': url,
        'log': str(log),
        'errors': errors,
    }


def stop(profile, port):
    (ROOT / 'services').mkdir(parents=True, exist_ok=True)
    (ROOT / 'services' / f'{profile}.stopped').touch()
    process = managed_process(profile, port)
    if process:
        subprocess.run(['taskkill.exe', '/PID', str(process['pid']), '/T', '/F'],
                       capture_output=True, text=True, errors='replace', check=True,
                       creationflags=subprocess.CREATE_NO_WINDOW)
    (ROOT / 'services' / f'windows-{profile}.json').unlink(missing_ok=True)


def check_local_address(host):
    try:
        with socket.socket() as probe:
            probe.bind((host, 0))
    except OSError as error:
        raise OSError(f'{host} is not available locally. Check windows-lan.json and its TLS certificate.') from error


def check_tls(host, cert, key):
    # Verify the chain, IP and key in memory before stopping a healthy service.
    server_context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    server_context.load_cert_chain(cert, key, password=b'')
    incoming, outgoing = ssl.MemoryBIO(), ssl.MemoryBIO()
    server = server_context.wrap_bio(outgoing, incoming, server_side=True)
    client = ssl.create_default_context().wrap_bio(incoming, outgoing, server_hostname=host)
    while True:
        try:
            client.do_handshake()
            return
        except ssl.SSLWantReadError:
            try:
                server.do_handshake()
            except ssl.SSLWantReadError:
                if not incoming.pending:
                    raise


def start(profile, port, restart=False):
    if not restart and managed_process(profile, port):
        return
    if profile != 'blog' and not (ROOT / 'profiles' / profile / 'package.json').is_file():
        raise FileNotFoundError(f'Profile {profile} is not installed; install its published package before starting it.')
    config = configuration()
    host = service_host(profile)
    args, directory = launch_arguments(profile, port, config, host=host)
    for path in (Path(args[0]), Path(args[1]), directory):
        if not path.exists():
            raise FileNotFoundError(f'{path} is missing; rerun ops/dsh-sre/install.py with the installed Node and DSH CLI.')
    if host != '127.0.0.1':
        check_local_address(host)
        check_tls(host, args[args.index('--tls-cert') + 1], args[args.index('--tls-key') + 1])
    if restart:
        stop(profile, port)
    (ROOT / 'services').mkdir(parents=True, exist_ok=True)
    with socket.socket() as probe:
        probe.settimeout(1)
        # A bind probe also rejects TIME_WAIT connections after a Windows restart.
        if probe.connect_ex((host, port)) == 0:
            raise OSError(f'Port {port} is already accepting connections; stop its owner before starting {profile}.')
    logs = ROOT / 'logs'
    logs.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ, DSH_HOME=str(ROOT))
    env['PATH'] = str(Path(config['node']).parent) + os.pathsep + env.get('PATH', '')
    env['NO_PROXY'] = ','.join(filter(None, [env.get('NO_PROXY'), '127.0.0.1,localhost,::1', host]))
    if env.get('HTTP_PROXY') and env.get('ALL_PROXY', '').lower().startswith('socks'):
        env['ALL_PROXY'] = env['HTTP_PROXY']
    with (logs / f'windows-{profile}.log').open('wb') as stdout, (logs / f'windows-{profile}.error.log').open('wb') as stderr:
        child = subprocess.Popen(args, cwd=directory, env=env, stdin=subprocess.DEVNULL,
                                 stdout=stdout, stderr=stderr, close_fds=True,
                                 creationflags=subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP)
    try:
        process = inspect_process(child.pid)
        if not process:
            raise RuntimeError(f'{profile} exited during startup; inspect {logs / f"windows-{profile}.error.log"}.')
        record = dict(process, profile=profile, port=port)
        with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=ROOT / 'services', delete=False) as stream:
            temporary = Path(stream.name)
            json.dump(record, stream)
        try:
            temporary.replace(ROOT / 'services' / f'windows-{profile}.json')
            (ROOT / 'services' / f'{profile}.stopped').unlink(missing_ok=True)
        finally:
            temporary.unlink(missing_ok=True)
    except BaseException:
        # Do not leave an untracked service if querying or saving its identity fails.
        if child.poll() is None:
            child.terminate()
        child.wait(timeout=10)
        raise


def follow_logs(profile):
    path = ROOT / 'logs' / f'windows-{profile}.log'
    with path.open(encoding='utf-8', errors='replace') as stream:
        print(''.join(stream.readlines()[-80:]), end='', flush=True)
        while True:
            text = stream.read()
            if text:
                print(text, end='', flush=True)
            elif path.stat().st_size < stream.tell():
                stream.seek(0)
            time.sleep(0.5)
