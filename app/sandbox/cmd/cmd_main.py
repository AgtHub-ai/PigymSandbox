import typer

from echo import app as echo_app

app = typer.Typer()

app.add_typer(echo_app)

if __name__ == "__main__":
    app()
