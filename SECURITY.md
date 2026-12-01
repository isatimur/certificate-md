# Security policy

## Supported versions

Only the latest release gets security fixes.

| Version | Supported |
| ------- | --------- |
| 0.1.x   | yes       |

## Report a vulnerability

Please do not open a public issue for a security problem.

Report it privately through GitHub: open the [Security tab](https://github.com/isatimur/certificate-md/security) of this repository and choose **Report a vulnerability**. This opens a private security advisory that only the maintainer can see.

Include:

- what the problem is and what an attacker can do with it,
- the steps or a small certificate JSON and CSV that show it,
- the version of certificate-md and Node you used.

You will get a first reply within 7 days. When a fix is ready, it ships in a new release, and the advisory names you unless you ask not to be named.

## What counts

certificate-md reads a certificate JSON file and a CSV file and writes HTML. Examples of issues we want to hear about:

- text from a JSON or CSV file that runs as script or HTML in the output (the engine escapes every value),
- an image URL that gets past the URL check (only https, `data:image` and relative paths are allowed),
- a file written outside the path given to `--out`,
- private data, such as email addresses, that ends up on the verify page.
