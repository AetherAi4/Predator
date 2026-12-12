/* Native check for madler/zlib#1303: two relative seeks on a write handle, then a write.
   Expected decoded length 15 (10 zero bytes + "HELLO"). Exit 0 = correct, 1 = wrong contents. */
#include <stdio.h>
#include <string.h>
#include "zlib.h"
int main(int argc, char **argv) {
    const char *p = argc > 1 ? argv[1] : "/tmp/poc_1303.gz";
    gzFile f = gzopen(p, "wb");
    if (!f) return 2;
    gzseek(f, 5, SEEK_CUR);
    gzseek(f, 5, SEEK_CUR);
    gzwrite(f, "HELLO", 5);
    gzclose(f);
    unsigned char buf[64]; int n;
    f = gzopen(p, "rb"); if (!f) return 2;
    n = gzread(f, buf, sizeof buf); gzclose(f);
    printf("decoded %d bytes\n", n);
    return (n == 15 && memcmp(buf + 10, "HELLO", 5) == 0) ? 0 : 1;
}
