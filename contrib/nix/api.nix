{ lib, buildGo127Module, version }:

buildGo127Module {
  pname = "opengym-api";
  inherit version;
  src = ./../../api;
  vendorHash = "sha256-NemDi50LOPFMhM4cnW8lVNs4fYes0tbutWPV7W9db9M=";
  subPackages = [ "." ];
  env.CGO_ENABLED = 0;

  postInstall = ''
    mv "$out/bin/app" "$out/bin/opengym-api"
  '';

  meta = with lib; {
    description = "openGym API for passkeys and workout data";
    homepage = "https://github.com/SergioJuniorCE/OpenGym";
    license = licenses.agpl3Plus;
    mainProgram = "opengym-api";
    platforms = platforms.linux;
  };
}
