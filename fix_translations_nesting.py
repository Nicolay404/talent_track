import json
import os

def fix_translations(file_path):
    if not os.path.exists(file_path):
        print(f"File {file_path} not found")
        return

    with open(file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    # Ensure rrhh is a dict at top level
    if 'rrhh' not in data or not isinstance(data['rrhh'], dict):
        data['rrhh'] = {}

    keys_to_nest = ['attendance', 'performance', 'onboarding', 'branches', 'shifts', 'reports', 'kpis', 'documents', 'requests']
    
    for key in keys_to_nest:
        if key in data and isinstance(data[key], dict) and key != 'rrhh':
            print(f"Nesting {key} into rrhh...")
            data['rrhh'][key] = data[key]
            del data[key]
    
    # Also handle some common ones that might be in the wrong place
    if 'attendancePage' in data:
        print("Merging attendancePage into rrhh.attendance...")
        if 'attendance' not in data['rrhh']:
            data['rrhh']['attendance'] = {}
        data['rrhh']['attendance'].update(data['attendancePage'])
        del data['attendancePage']

    with open(file_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

# Fix es.json and en.json
fix_translations(r'c:\talent_track\frontend\src\locales\es.json')
fix_translations(r'c:\talent_track\frontend\src\locales\en.json')
