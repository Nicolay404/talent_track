with open(r'c:\talent_track\frontend\src\pages\rrhh\EmpleadosPage.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

balance = 0
for i, line in enumerate(lines):
    balance += line.count('{')
    balance -= line.count('}')
    print(f"{i+1}: {balance} | {line.strip()[:50]}")
    if balance < 1 and i > 11 and i < 500: # We expect balance >= 1 inside the component
         pass # print something if balance drops to 0 early

