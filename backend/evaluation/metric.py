import time


def measure_latency(func, *args, **kwargs):
    start = time.perf_counter()

    result = func(*args, **kwargs)

    elapsed = time.perf_counter() - start

    return result, round(elapsed, 3)


def calculate_token_cost(
    input_tokens,
    output_tokens,
    input_price=None,
    output_price=None
):
    if None in (
        input_tokens,
        output_tokens,
        input_price,
        output_price
    ):
        return None

    cost = (
        input_tokens * input_price / 1_000_000
        + output_tokens * output_price / 1_000_000
    )

    return round(cost, 8)