function callBackend(endpoint) {
    fetch(endpoint)
        .then(res => res.json())
        .then(data => console.log(data));
}