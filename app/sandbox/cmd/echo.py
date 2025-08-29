import typer

app = typer.Typer()


@app.command()
def echo(message: str):
    typer.echo(message)
