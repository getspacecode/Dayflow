<meta name="viewport" content="width=device-width, initial-scale=1">

<form id="form">
    <input type="hidden" name="token" value="{{ $token }}">
    <input type="hidden" name="email" value="{{ $email }}">
    <input type="password" name="password" placeholder="New password" minlength="8" required>
    <input type="password" name="password_confirmation" placeholder="Repeat password" minlength="8" required>
    <button>Save password</button>
</form>
<p id="message"></p>

<script>
    const form = document.getElementById('form');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const res = await fetch('/api/reset-password', {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: new FormData(form),
        });
        const data = await res.json();

        document.getElementById('message').textContent = data.message;
    });
</script>
