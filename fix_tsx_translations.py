import os
import re

directory = r'c:\talent_track\frontend\src\pages\rrhh'
sections = ['attendance', 'performance', 'onboarding', 'branches', 'shifts', 'reports', 'kpis', 'documents', 'requests']

def fix_file(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original_content = content
    
    for section in sections:
        # Match t('section.something') bit not t('rrhh.section.something')
        # We also handle double quotes t("...")
        pattern = r"t\(['\"]" + re.escape(section) + r"\."
        replacement = "t('rrhh." + section + "."
        
        # Simple string replace for common cases
        content = content.replace(f"t('{section}.", f"t('rrhh.{section}.")
        content = content.replace(f't("{section}.', f't("rrhh.{section}.')
        
    if content != original_content:
        print(f"Fixed {file_path}")
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)

for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith('.tsx') or file.endswith('.ts'):
            fix_file(os.path.join(root, file))
