import requests
import json

def test_api():
    api_key = "4812b6d811bebbb890744837"
    url = f"https://v6.exchangerate-api.com/v6/{api_key}/latest/USD"
    try:
        r = requests.get(url)
        data = r.json()
        print(f"Status: {data.get('result')}")
        if data.get('result') == 'success':
            rates = data.get('conversion_rates', {})
            print(f"PEN: {rates.get('PEN')}")
            print(f"EUR: {rates.get('EUR')}")
        else:
            print(f"Error Type: {data.get('error-type')}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_api()
