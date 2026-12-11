export const BUILDER_GOLDEN: Record<
  string,
  { instructions: Array<{ program: string; keys: string[]; data: string }>; message: string }
> = {
  "transfer+memo": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "11111111111111111111111111111111",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:-W",
        ],
        data: "0200000087d6120000000000",
      },
      {
        program: "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
        keys: [],
        data: "68c3a96c6c6f20e29c93",
      },
    ],
    message:
      "0100030543c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a37e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f20306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000000000000000000000000000000000000000000000000000000000000000000000054a535a992921064d24e87160da387c7c35b5ddbc92bb81e41fa8404105448dc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100402000502f0010000020009030900000000000000030200010c0200000087d612000000000004000a68c3a96c6c6f20e29c93",
  },
  transfer: {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "11111111111111111111111111111111",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:-W",
        ],
        data: "020000000500000000000000",
      },
    ],
    message:
      "0100020443c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a37e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f20306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000000000000000000000000000000000000000000000000000000000000000000000c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100302000502f0010000020009030900000000000000030200010c020000000500000000000000",
  },
  "token.transfer spl-token create=false memo=undefined hook=false": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "0ce80300000000000006",
      },
    ],
    message:
      "0100030643c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837bc6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d610306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1d765a193d9cbe146ceeb79ac1cb485ed5f5b37913a8cf5857eff00a966e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100303000502f00100000300090309000000000000000404010502000a0ce80300000000000006",
  },
  "token.transfer spl-token create=false memo=m hook=false": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "0ce80300000000000006",
      },
      {
        program: "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
        keys: [],
        data: "6d",
      },
    ],
    message:
      "0100040743c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837bc6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d610306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1d765a193d9cbe146ceeb79ac1cb485ed5f5b37913a8cf5857eff00a966e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8054a535a992921064d24e87160da387c7c35b5ddbc92bb81e41fa8404105448dc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100403000502f00100000300090309000000000000000404010502000a0ce803000000000000060600016d",
  },
  "token.transfer spl-token create=true memo=undefined hook=false": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:--",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "11111111111111111111111111111111:--",
          "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA:--",
        ],
        data: "",
      },
      {
        program: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "0ce80300000000000006",
      },
    ],
    message:
      "0100060943c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3c6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d61e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000008c97258f4e2489f1bb3d1029148e0d830b5a1399daff1084048e7bd8dbe9f8597e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f266e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8000000000000000000000000000000000000000000000000000000000000000006ddf6e1d765a193d9cbe146ceeb79ac1cb485ed5f5b37913a8cf5857eff00a9c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100403000502f00100000300090309000000000000000406000105060708000804020601000a0ce80300000000000006",
  },
  "token.transfer spl-token create=true memo=m hook=false": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:--",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "11111111111111111111111111111111:--",
          "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA:--",
        ],
        data: "",
      },
      {
        program: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "0ce80300000000000006",
      },
      {
        program: "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
        keys: [],
        data: "6d",
      },
    ],
    message:
      "0100070a43c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3c6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d61e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000008c97258f4e2489f1bb3d1029148e0d830b5a1399daff1084048e7bd8dbe9f8597e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f266e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8000000000000000000000000000000000000000000000000000000000000000006ddf6e1d765a193d9cbe146ceeb79ac1cb485ed5f5b37913a8cf5857eff00a9054a535a992921064d24e87160da387c7c35b5ddbc92bb81e41fa8404105448dc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf10040300090309000000000000000406000105060708000804020601000a0ce803000000000000060900016d",
  },
  "approve spl-token": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "0d2a0000000000000006",
      },
    ],
    message:
      "0100040643c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1d765a193d9cbe146ceeb79ac1cb485ed5f5b37913a8cf5857eff00a966e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a87e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f2c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100302000502f00100000200090309000000000000000304010405000a0d2a0000000000000006",
  },
  "revoke spl-token": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "05",
      },
    ],
    message:
      "0100020443c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1d765a193d9cbe146ceeb79ac1cb485ed5f5b37913a8cf5857eff00a9c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100302000502f0010000020009030900000000000000030201000105",
  },
  "createATA spl-token": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:--",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "11111111111111111111111111111111:--",
          "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA:--",
        ],
        data: "",
      },
    ],
    message:
      "0100050743c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3c6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d610306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000008c97258f4e2489f1bb3d1029148e0d830b5a1399daff1084048e7bd8dbe9f85966e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8000000000000000000000000000000000000000000000000000000000000000006ddf6e1d765a193d9cbe146ceeb79ac1cb485ed5f5b37913a8cf5857eff00a9c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100302000502f0010000020009030900000000000000030600010004050600",
  },
  "token.transfer spl-token-2022 create=false memo=undefined hook=false": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "1a01f203000000000000060a00000000000000",
      },
    ],
    message:
      "0100030643c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837bc6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d610306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfc66e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100303000502f0010000030009030900000000000000040401050200131a01f203000000000000060a00000000000000",
  },
  "token.transfer spl-token-2022 create=false memo=undefined hook=true": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
          "3xxDCjN8s6MgNHwdRExRLa6gHmmRTWPnRRKarBrCh9oE:-W",
          "BGFnhLLxja28RXWqGiPH1LVubgvdDYZuCR3YPEM2fGxf:--",
          "4cTBbNnwh8oUgKDJMgAkZ7WK9vGscV3HoNBb58VQ29Cu:SW",
          "3ARMH9zfVCnU2TKiphU4xcEyWdA45fc1sjKEtYMdf3gr:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:--",
          "4Q8dJ5aUjEzSxgJ1Wc2oKEn5sPVydTX2g2Z8KEGVu8Bg:--",
          "9ooB3gxiobVNwnxhNbN3bimGEEhpgLg2695b6JvKTECX:--",
        ],
        data: "1a01f203000000000000060a00000000000000",
      },
    ],
    message:
      "0200070c43c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a335a7fe6fd023be8b1cf270fecd351e16f467022dcdad36f475425fea31cd0faae92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837bc6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d612c0cbeb3d6192702d6c38e065223b2055ff4f8a691a752f437281cf2876ca3290306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfc66e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8987d4d54eb3540203024fbc853838edded0faa36d3128de1179c39d916aef478202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f32800ab7f72f8a8db0c47037fe9f08a1fc5cd9274d60ec2ff26f5374a7fae1e782da6bbc9db481e04b096f6a5065bcdd406f169949f6d307a57b1beeb46e1b80c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100305000502f0010000050009030900000000000000060b0207030004080109000a0b131a01f203000000000000060a00000000000000",
  },
  "token.transfer spl-token-2022 create=false memo=m hook=false": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "1a01f203000000000000060a00000000000000",
      },
      {
        program: "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
        keys: [],
        data: "6d",
      },
    ],
    message:
      "0100040743c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837bc6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d610306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfc66e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8054a535a992921064d24e87160da387c7c35b5ddbc92bb81e41fa8404105448dc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100403000502f0010000030009030900000000000000040401050200131a01f203000000000000060a000000000000000600016d",
  },
  "token.transfer spl-token-2022 create=false memo=m hook=true": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
          "3xxDCjN8s6MgNHwdRExRLa6gHmmRTWPnRRKarBrCh9oE:-W",
          "BGFnhLLxja28RXWqGiPH1LVubgvdDYZuCR3YPEM2fGxf:--",
          "4cTBbNnwh8oUgKDJMgAkZ7WK9vGscV3HoNBb58VQ29Cu:SW",
          "3ARMH9zfVCnU2TKiphU4xcEyWdA45fc1sjKEtYMdf3gr:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:--",
          "4Q8dJ5aUjEzSxgJ1Wc2oKEn5sPVydTX2g2Z8KEGVu8Bg:--",
          "9ooB3gxiobVNwnxhNbN3bimGEEhpgLg2695b6JvKTECX:--",
        ],
        data: "1a01f203000000000000060a00000000000000",
      },
      {
        program: "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
        keys: [],
        data: "6d",
      },
    ],
    message:
      "0200080d43c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a335a7fe6fd023be8b1cf270fecd351e16f467022dcdad36f475425fea31cd0faae92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837bc6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d612c0cbeb3d6192702d6c38e065223b2055ff4f8a691a752f437281cf2876ca3290306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfc66e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8987d4d54eb3540203024fbc853838edded0faa36d3128de1179c39d916aef478202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f32800ab7f72f8a8db0c47037fe9f08a1fc5cd9274d60ec2ff26f5374a7fae1e782da6bbc9db481e04b096f6a5065bcdd406f169949f6d307a57b1beeb46e1b80054a535a992921064d24e87160da387c7c35b5ddbc92bb81e41fa8404105448dc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100405000502f0010000050009030900000000000000060b0207030004080109000a0b131a01f203000000000000060a000000000000000c00016d",
  },
  "token.transfer spl-token-2022 create=true memo=undefined hook=false": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:--",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "11111111111111111111111111111111:--",
          "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb:--",
        ],
        data: "",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "1a01f203000000000000060a00000000000000",
      },
    ],
    message:
      "0100060943c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3c6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d61e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000008c97258f4e2489f1bb3d1029148e0d830b5a1399daff1084048e7bd8dbe9f8597e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f266e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8000000000000000000000000000000000000000000000000000000000000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfcc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100403000502f0010000030009030900000000000000040600010506070800080402060100131a01f203000000000000060a00000000000000",
  },
  "token.transfer spl-token-2022 create=true memo=undefined hook=true": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:--",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "11111111111111111111111111111111:--",
          "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb:--",
        ],
        data: "",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
          "3xxDCjN8s6MgNHwdRExRLa6gHmmRTWPnRRKarBrCh9oE:-W",
          "BGFnhLLxja28RXWqGiPH1LVubgvdDYZuCR3YPEM2fGxf:--",
          "4cTBbNnwh8oUgKDJMgAkZ7WK9vGscV3HoNBb58VQ29Cu:SW",
          "3ARMH9zfVCnU2TKiphU4xcEyWdA45fc1sjKEtYMdf3gr:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:--",
          "4Q8dJ5aUjEzSxgJ1Wc2oKEn5sPVydTX2g2Z8KEGVu8Bg:--",
          "9ooB3gxiobVNwnxhNbN3bimGEEhpgLg2695b6JvKTECX:--",
        ],
        data: "1a01f203000000000000060a00000000000000",
      },
    ],
    message:
      "02000a0f43c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a335a7fe6fd023be8b1cf270fecd351e16f467022dcdad36f475425fea31cd0faac6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d61e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b2c0cbeb3d6192702d6c38e065223b2055ff4f8a691a752f437281cf2876ca3290306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000008c97258f4e2489f1bb3d1029148e0d830b5a1399daff1084048e7bd8dbe9f8597e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f266e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8000000000000000000000000000000000000000000000000000000000000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfc987d4d54eb3540203024fbc853838edded0faa36d3128de1179c39d916aef478202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f32800ab7f72f8a8db0c47037fe9f08a1fc5cd9274d60ec2ff26f5374a7fae1e782da6bbc9db481e04b096f6a5065bcdd406f169949f6d307a57b1beeb46e1b80c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100405000502f0010000050009030900000000000000060600020708090a000a0b03080200040b010c000d0e131a01f203000000000000060a00000000000000",
  },
  "token.transfer spl-token-2022 create=true memo=m hook=false": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:--",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "11111111111111111111111111111111:--",
          "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb:--",
        ],
        data: "",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "1a01f203000000000000060a00000000000000",
      },
      {
        program: "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
        keys: [],
        data: "6d",
      },
    ],
    message:
      "0100070a43c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3c6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d61e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000008c97258f4e2489f1bb3d1029148e0d830b5a1399daff1084048e7bd8dbe9f8597e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f266e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8000000000000000000000000000000000000000000000000000000000000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfc054a535a992921064d24e87160da387c7c35b5ddbc92bb81e41fa8404105448dc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf1004030009030900000000000000040600010506070800080402060100131a01f203000000000000060a000000000000000900016d",
  },
  "token.transfer spl-token-2022 create=true memo=m hook=true": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:--",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "11111111111111111111111111111111:--",
          "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb:--",
        ],
        data: "",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
          "3xxDCjN8s6MgNHwdRExRLa6gHmmRTWPnRRKarBrCh9oE:-W",
          "BGFnhLLxja28RXWqGiPH1LVubgvdDYZuCR3YPEM2fGxf:--",
          "4cTBbNnwh8oUgKDJMgAkZ7WK9vGscV3HoNBb58VQ29Cu:SW",
          "3ARMH9zfVCnU2TKiphU4xcEyWdA45fc1sjKEtYMdf3gr:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:--",
          "4Q8dJ5aUjEzSxgJ1Wc2oKEn5sPVydTX2g2Z8KEGVu8Bg:--",
          "9ooB3gxiobVNwnxhNbN3bimGEEhpgLg2695b6JvKTECX:--",
        ],
        data: "1a01f203000000000000060a00000000000000",
      },
      {
        program: "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
        keys: [],
        data: "6d",
      },
    ],
    message:
      "02000b1043c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a335a7fe6fd023be8b1cf270fecd351e16f467022dcdad36f475425fea31cd0faac6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d61e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b2c0cbeb3d6192702d6c38e065223b2055ff4f8a691a752f437281cf2876ca3290306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000008c97258f4e2489f1bb3d1029148e0d830b5a1399daff1084048e7bd8dbe9f8597e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f266e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8000000000000000000000000000000000000000000000000000000000000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfc987d4d54eb3540203024fbc853838edded0faa36d3128de1179c39d916aef478202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f32800ab7f72f8a8db0c47037fe9f08a1fc5cd9274d60ec2ff26f5374a7fae1e782da6bbc9db481e04b096f6a5065bcdd406f169949f6d307a57b1beeb46e1b80054a535a992921064d24e87160da387c7c35b5ddbc92bb81e41fa8404105448dc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf1004050009030900000000000000060600020708090a000a0b03080200040b010c000d0e131a01f203000000000000060a000000000000000f00016d",
  },
  "approve spl-token-2022": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "0d2a0000000000000006",
      },
    ],
    message:
      "0100040643c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfc66e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a87e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f2c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100302000502f00100000200090309000000000000000304010405000a0d2a0000000000000006",
  },
  "revoke spl-token-2022": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        keys: [
          "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "05",
      },
    ],
    message:
      "0100020443c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3e92839550965ffd4d64acaaf46d45df7318e5b4f57c90c487d60625d829b837b0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfcc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100302000502f0010000020009030900000000000000030201000105",
  },
  "createATA spl-token-2022": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:--",
          "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs:--",
          "11111111111111111111111111111111:--",
          "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb:--",
        ],
        data: "",
      },
    ],
    message:
      "0100050743c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3c6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d610306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a400000008c97258f4e2489f1bb3d1029148e0d830b5a1399daff1084048e7bd8dbe9f85966e5188a1308a1db90b6d31f3fbdca8c3df2678c8112dfdd3d192c5a3cc457a8000000000000000000000000000000000000000000000000000000000000000006ddf6e1ee758fde18425dbce46ccddab61afc4d83b90d27febdf928d8a18bfcc4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100302000502f0010000020009030900000000000000030600010004050600",
  },
  "stake.delegate": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "Stake11111111111111111111111111111111111111",
        keys: [
          "6Wc1m5Vq7pN1cGpvBX4NGdMYo1m1cYTTb1uEEmhD3Q7p:-W",
          "Vote111111111111111111111111111111111111111:--",
          "SysvarC1ock11111111111111111111111111111111:--",
          "SysvarStakeHistory1111111111111111111111111:--",
          "StakeConfig11111111111111111111111111111111:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "02000000",
      },
    ],
    message:
      "0100060843c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a351dfde16dd6f47631af186ab29cf7836560e09d68d8e6686c09c4568cf8842570306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc0000000000761481d357474bb7c4d7624ebd3bdb3d8355e73d11043fc0da353800000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000006a1d817a502050b680791e6ce6db88e1e5b7150f61fc6790a4eb4d100000000c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100302000502f001000002000903090000000000000003060104050607000402000000",
  },
  "stake.undelegate": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "Stake11111111111111111111111111111111111111",
        keys: [
          "6Wc1m5Vq7pN1cGpvBX4NGdMYo1m1cYTTb1uEEmhD3Q7p:-W",
          "SysvarC1ock11111111111111111111111111111111:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "05000000",
      },
    ],
    message:
      "0100030543c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a351dfde16dd6f47631af186ab29cf7836560e09d68d8e6686c09c4568cf8842570306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b2100000000c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100302000502f001000002000903090000000000000003030104000405000000",
  },
  "stake.withdraw": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "Stake11111111111111111111111111111111111111",
        keys: [
          "6Wc1m5Vq7pN1cGpvBX4NGdMYo1m1cYTTb1uEEmhD3Q7p:-W",
          "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM:-W",
          "SysvarC1ock11111111111111111111111111111111:--",
          "SysvarStakeHistory1111111111111111111111111:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "04000000b168de3a00000000",
      },
    ],
    message:
      "0100040743c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a351dfde16dd6f47631af186ab29cf7836560e09d68d8e6686c09c4568cf8842577e8c088760bfde1dddcf32c17f209b8242ee52aaf131facd88d0ea2c6d0b06f20306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff4000000c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100303000502f0010000030009030900000000000000040501020506000c04000000b168de3a00000000",
  },
  "stake.split": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "02f0010000",
      },
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "11111111111111111111111111111111",
        keys: [
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "0900000043c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a30c000000000000007374616b653a616263313233c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000",
      },
      {
        program: "Stake11111111111111111111111111111111111111",
        keys: [
          "6Wc1m5Vq7pN1cGpvBX4NGdMYo1m1cYTTb1uEEmhD3Q7p:-W",
          "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:-W",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "0300000000f2052a01000000",
      },
    ],
    message:
      "0100030643c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3c6fa7af3bedbad3a3d65f36aabc97431b1bbe4c2d2f6e0e47ca60203452f5d6151dfde16dd6f47631af186ab29cf7836560e09d68d8e6686c09c4568cf8842570306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a40000000000000000000000000000000000000000000000000000000000000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100403000502f001000003000903090000000000000004020100600900000043c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a30c000000000000007374616b653a616263313233c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000005030201000c0300000000f2052a01000000",
  },
  "stake.createAccount": {
    instructions: [
      {
        program: "ComputeBudget111111111111111111111111111111",
        keys: [],
        data: "030900000000000000",
      },
      {
        program: "11111111111111111111111111111111",
        keys: [
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:SW",
          "6Wc1m5Vq7pN1cGpvBX4NGdMYo1m1cYTTb1uEEmhD3Q7p:-W",
        ],
        data: "0300000043c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a30c000000000000007374616b653a616263313233809fbd3b00000000c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000",
      },
      {
        program: "Stake11111111111111111111111111111111111111",
        keys: [
          "6Wc1m5Vq7pN1cGpvBX4NGdMYo1m1cYTTb1uEEmhD3Q7p:-W",
          "SysvarRent111111111111111111111111111111111:--",
        ],
        data: "0000000043c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a343c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a3000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
      },
      {
        program: "Stake11111111111111111111111111111111111111",
        keys: [
          "6Wc1m5Vq7pN1cGpvBX4NGdMYo1m1cYTTb1uEEmhD3Q7p:-W",
          "Vote111111111111111111111111111111111111111:--",
          "SysvarC1ock11111111111111111111111111111111:--",
          "SysvarStakeHistory1111111111111111111111111:--",
          "StakeConfig11111111111111111111111111111111:--",
          "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG:S-",
        ],
        data: "02000000",
      },
    ],
    message:
      "0100080a43c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a351dfde16dd6f47631af186ab29cf7836560e09d68d8e6686c09c4568cf8842570306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a40000000000000000000000000000000000000000000000000000000000000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d517192c5c51218cc94c3d4af17f58daee089ba1fd44e3dbd98a000000000761481d357474bb7c4d7624ebd3bdb3d8355e73d11043fc0da353800000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000006a1d817a502050b680791e6ce6db88e1e5b7150f61fc6790a4eb4d100000000c4a390ae0c968625cd13dc7f5c1d931f9be770a9460054c2077293e9cfcfbf100402000903090000000000000003020001680300000043c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a30c000000000000007374616b653a616263313233809fbd3b00000000c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000004020105740000000043c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a343c2f1eb1c05d1ebf83a962ada472bb1b73e3760d8293b927984df18276d03a300000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000004060106070809000402000000",
  },
};
