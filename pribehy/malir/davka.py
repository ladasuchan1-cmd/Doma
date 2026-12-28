"""Export po jednom obrázku v samostatném procesu, aby se paměť vždycky uvolnila: python davka.py id id …"""
import subprocess, sys, time, resource
for i in sys.argv[1:]:
    t = time.time(); r = subprocess.run(['./env/bin/python', '-W', 'ignore', 'export.py', 'ven', '/home/user/Doma/pribehy/obrazky', i], capture_output=True, text=True)
    print(i, 'ok' if r.returncode == 0 else f'CHYBA {r.returncode} {r.stderr[-300:]}', round(time.time() - t), 's', round(resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss / 1024), 'MB', flush=True)
