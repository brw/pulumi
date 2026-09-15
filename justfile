set lazy
set lists
set unstable
# set default-list
set ignore-comments

[no-exit-message]
default *args:
  @just update && just up {{ args }}

update *args="--interactive":
  @bun update {{ args }}

up *args:
  pulumi up --parallel=256 {{ args }}

