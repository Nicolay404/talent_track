
import os
import django
import sys

# Setup Django environment
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from django.contrib.auth import get_user_model, authenticate

def check_login():
    User = get_user_model()
    email = "empleado@empresa.com"
    password = "empleado123"
    
    print(f"--- Debugging Login for {email} ---")
    
    try:
        user = User.objects.get(email=email)
        print(f"User found: ID={user.id}")
        print(f"is_active: {user.is_active}")
        print(f"estado: {getattr(user, 'estado', 'N/A')}")
        
        # Check password directly
        is_correct = user.check_password(password)
        print(f"user.check_password('{password}'): {is_correct}")
        
        # Try authenticate function (simulates what the view does)
        # Note: authenticate requires request usually, but let's try with basic credentials
        auth_user = authenticate(email=email, password=password)
        print(f"authenticate(email=..., password=...): {auth_user}")
        
        if auth_user is None:
             print("Authentication failed via Django authenticate()!")
             # Why?
             if not is_correct:
                 print("Reason: Password mismatch.")
             elif not user.is_active:
                 print("Reason: User is inactive.")
        else:
             print("Authentication SUCCESSFUL via Django authenticate().")

    except User.DoesNotExist:
        print("User does NOT exist in the database.")

if __name__ == "__main__":
    check_login()
